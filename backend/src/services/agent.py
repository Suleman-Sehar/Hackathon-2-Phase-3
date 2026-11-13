"""
Gemini Agent Integration & Runner

Stateless agent that processes user messages through Gemini API
with function calling for task management operations.

This module provides:
- ToolCallRecord, AgentResponse, AgentConfig dataclasses
- run_gemini_agent() for processing messages with tool execution loop
- run_gemini_agent_safe() error handling wrapper
- build_contents_from_history() for history conversion

All context is passed per-request; configuration is read from environment.
"""

import os
import logging
from dataclasses import dataclass
from typing import Any, Optional

from google import genai
from google.genai import errors as genai_errors
from google.genai import types
from sqlmodel.ext.asyncio.session import AsyncSession

from src.gemini.tools import get_task_tools
from src.services.task_tools import dispatch_tool
from src.services.prompts import SYSTEM_PROMPT

logger = logging.getLogger(__name__)


# =============================================================================
# Data Classes (T006, T007, T008)
# =============================================================================

@dataclass
class ToolCallRecord:
    """Record of a tool invocation during agent processing."""
    name: str
    arguments: dict[str, Any]
    result: dict[str, Any]


@dataclass
class AgentResponse:
    """Response from the agent runner."""
    text: str
    tool_calls: list[ToolCallRecord]
    conversation_id: Optional[int] = None


@dataclass
class AgentConfig:
    """Agent configuration loaded from environment."""
    api_key: str
    model: str = "gemini-2.0-flash"
    max_iterations: int = 5
    max_history_messages: int = 20
    max_tokens: int = 90000

    @classmethod
    def from_env(cls) -> "AgentConfig":
        """Load configuration from environment variables."""
        api_key = os.environ.get("GEMINI_API_KEY", "").strip()
        if not api_key:
            raise ValueError("GEMINI_API_KEY environment variable is required")
        return cls(
            api_key=api_key,
            model=os.environ.get("GEMINI_MODEL", "gemini-2.0-flash").strip() or "gemini-2.0-flash",
            max_iterations=int(os.environ.get("MAX_TOOL_ITERATIONS", "5")),
            max_history_messages=int(os.environ.get("MAX_HISTORY_MESSAGES", os.environ.get("HISTORY_MESSAGE_LIMIT", "20")))
        )


# =============================================================================
# Client / Config (read from environment per request)
# =============================================================================

_client_cache: dict[tuple[str, str], genai.Client] = {}


def get_gemini_client() -> genai.Client:
    """Get or create a Gemini client for the current API key."""
    config = AgentConfig.from_env()
    cache_key = (config.api_key, config.model)
    client = _client_cache.get(cache_key)
    if client is None:
        _client_cache.clear()
        client = genai.Client(api_key=config.api_key)
        _client_cache[cache_key] = client
        logger.info("Initialized Gemini client with model=%s", config.model)
    return client


def get_config() -> AgentConfig:
    """Get agent configuration from environment."""
    return AgentConfig.from_env()


# =============================================================================
# History Building (T014, T031, T032)
# =============================================================================

def build_contents_from_history(
    history: list[dict],
    max_messages: int = 20
) -> list[types.Content]:
    """
    Convert conversation history to Gemini contents format.

    Args:
        history: List of {"role": "user"|"assistant", "content": "..."}
        max_messages: Maximum messages to include (oldest pruned)

    Returns:
        Gemini-compatible contents array
    """
    # Truncate to most recent messages (T031)
    recent = history[-max_messages:] if len(history) > max_messages else history

    contents = []
    for msg in recent:
        # Map assistant role to model role for Gemini (T032)
        role = "model" if msg["role"] == "assistant" else "user"
        contents.append(types.Content(
            role=role,
            parts=[types.Part(text=msg["content"])]
        ))

    return contents


def estimate_tokens(text: str) -> int:
    """Rough token estimation (4 chars per token average). (T015)"""
    return len(text) // 4


def should_truncate_history(
    history: list[dict],
    new_message: str,
    system_prompt: str,
    max_tokens: int = 90000
) -> bool:
    """Check if history needs truncation based on token estimation. (T033)"""
    total = estimate_tokens(system_prompt) + estimate_tokens(new_message)
    for msg in history:
        total += estimate_tokens(msg.get("content", ""))
    return total > max_tokens


# =============================================================================
# Execute Tool Wrapper (T021)
# =============================================================================

async def execute_tool(
    name: str,
    args: dict[str, Any],
    session: AsyncSession
) -> dict[str, Any]:
    """
    Execute a tool by name with given arguments.

    Wraps dispatch_tool from task_tools module for agent use.

    Args:
        name: Name of the tool to execute
        args: Arguments for the tool (includes user_id)
        session: Database session for operations

    Returns:
        JSON-serializable result dictionary
    """
    return await dispatch_tool(session, name, args)


# =============================================================================
# Main Agent Runner (T016-T030)
# =============================================================================

async def run_gemini_agent(
    user_id: str,
    history: list[dict],
    new_message: str,
    db_session: AsyncSession
) -> AgentResponse:
    """
    Process a user message through the Gemini agent.

    This is the core agent function that:
    1. Builds contents from conversation history
    2. Calls Gemini API with tool declarations
    3. Executes any function calls in a loop
    4. Returns final text response with tool call records

    Args:
        user_id: Authenticated user's ID for tool execution (injected into all tool calls)
        history: Previous conversation messages [{"role": "user"|"assistant", "content": "..."}]
        new_message: Current user message
        db_session: Database session for tool execution

    Returns:
        AgentResponse with final text and list of executed tool calls
    """
    client = get_gemini_client()
    config = get_config()

    # T017: Validate input - empty message check
    if not new_message.strip():
        return AgentResponse(
            text="I didn't catch that. Could you say something?",
            tool_calls=[]
        )

    logger.info("Agent request started user_id=%s message=%s", user_id, new_message[:50])

    # Build contents from history
    contents = build_contents_from_history(history, config.max_history_messages)

    # Add new user message
    contents.append(types.Content(
        role="user",
        parts=[types.Part(text=new_message)]
    ))

    # Prepare configuration with system instruction and tools
    gen_config = types.GenerateContentConfig(
        system_instruction=SYSTEM_PROMPT,
        tools=[get_task_tools()],
        automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True)
    )

    # Tool execution tracking
    tool_calls_executed: list[ToolCallRecord] = []

    # T027-T030: Tool execution loop with max iterations
    for iteration in range(config.max_iterations):
        logger.debug("Gemini call iteration=%s", iteration)

        # Call Gemini API
        response = await client.aio.models.generate_content(
            model=config.model,
            contents=contents,
            config=gen_config
        )

        # T018, T019: Check for function calls
        if not response.function_calls:
            # No function calls - return final text response
            final_text = response.text or "I'm not sure how to respond to that."
            logger.info(
                "Response generated text_length=%s tool_count=%s",
                len(final_text),
                len(tool_calls_executed),
            )
            return AgentResponse(
                text=final_text,
                tool_calls=tool_calls_executed
            )

        # Process function calls
        function_parts = []
        for fc in response.function_calls:
            fn_name = fc.name
            fn_args = dict(fc.args) if fc.args else {}

            # T020: Security - Inject user_id into every tool call
            fn_args["user_id"] = user_id

            # T025: Log function call detection
            logger.info("Function call detected tool=%s", fn_name)

            # T021: Execute tool via dispatch
            result = await execute_tool(fn_name, fn_args, db_session)

            # T026: Log tool execution result
            logger.info("Tool execution result tool=%s status=%s", fn_name, result.get("status"))

            # T022: Track execution
            tool_calls_executed.append(ToolCallRecord(
                name=fn_name,
                arguments=fn_args,
                result=result
            ))

            # T023: Build FunctionResponse for Gemini
            function_parts.append(types.Part(
                function_response=types.FunctionResponse(
                    name=fn_name,
                    response=result
                )
            ))

        # T024: Append model response and function results to contents
        contents.append(response.candidates[0].content)
        contents.append(types.Content(role="function", parts=function_parts))

    # T028, T029: Max iterations reached - return pause message
    logger.warning("Max tool iterations reached")
    return AgentResponse(
        text="I've been working on that but need to pause. Could you try again?",
        tool_calls=tool_calls_executed
    )


# =============================================================================
# Error Handling Wrapper (T034-T040)
# =============================================================================

def _is_missing_or_invalid_api_key(exc: Exception) -> bool:
    msg = str(exc).lower()
    markers = [
        "api key not valid",
        "api_key_invalid",
        "invalid api key",
        "api key expired",
        "api key missing",
        "missing key",
        "permission denied",
        "unauthenticated",
        "401",
        "403",
    ]
    return any(m in msg for m in markers)


def _is_rate_limited(exc: Exception) -> bool:
    if isinstance(exc, genai_errors.ClientError):
        code = getattr(exc, "code", None) or getattr(exc, "status", None)
        if str(code) == "429":
            return True
    msg = str(exc).lower()
    return "429" in msg or "rate" in msg or "quota" in msg or "resource exhausted" in msg


def _is_model_unavailable(exc: Exception) -> bool:
    msg = str(exc).lower()
    markers = [
        "model",
        "not found",
        "not supported",
        "unavailable",
        "404",
    ]
    return any(m in msg for m in markers) and ("model" in msg or "404" in msg)


async def run_gemini_agent_safe(
    user_id: str,
    history: list[dict],
    new_message: str,
    db_session: AsyncSession
) -> AgentResponse:
    """
    Safe wrapper for run_gemini_agent with comprehensive error handling.

    This is the PRIMARY INTERFACE for the chat endpoint. It catches all
    Gemini API errors and returns friendly user messages.

    Args:
        user_id: Authenticated user's ID
        history: Previous conversation messages
        new_message: Current user message
        db_session: Database session for tool execution

    Returns:
        AgentResponse - always returns a response, never raises
    """
    try:
        return await run_gemini_agent(user_id, history, new_message, db_session)

    except ValueError:
        # Configuration errors (missing/invalid env configuration)
        logger.exception("Gemini configuration error")
        return AgentResponse(
            text="The AI assistant isn't configured correctly yet. Please check the server's API key settings.",
            tool_calls=[]
        )

    except genai_errors.ClientError as exc:
        logger.exception("Gemini client error type=%s", type(exc).__name__)
        if _is_rate_limited(exc):
            return AgentResponse(
                text="I'm a bit busy right now. Please try again in a moment!",
                tool_calls=[]
            )
        if _is_missing_or_invalid_api_key(exc):
            return AgentResponse(
                text="The AI assistant isn't configured correctly yet. Please check the server's API key settings.",
                tool_calls=[]
            )
        if _is_model_unavailable(exc):
            return AgentResponse(
                text="The AI model is currently unavailable. Please try again later.",
                tool_calls=[]
            )
        return AgentResponse(
            text="Something went wrong on my end. Please try again.",
            tool_calls=[]
        )

    except genai_errors.ServerError as exc:
        logger.exception("Gemini server error type=%s", type(exc).__name__)
        if _is_rate_limited(exc):
            return AgentResponse(
                text="I'm a bit busy right now. Please try again in a moment!",
                tool_calls=[]
            )
        if _is_model_unavailable(exc):
            return AgentResponse(
                text="The AI model is currently unavailable. Please try again later.",
                tool_calls=[]
            )
        return AgentResponse(
            text="I'm having trouble connecting. Please try again shortly.",
            tool_calls=[]
        )

    except genai_errors.APIError as exc:
        logger.exception("Gemini API error type=%s", type(exc).__name__)
        if _is_rate_limited(exc):
            return AgentResponse(
                text="I'm a bit busy right now. Please try again in a moment!",
                tool_calls=[]
            )
        return AgentResponse(
            text="Something went wrong on my end. Please try again.",
            tool_calls=[]
        )

    except Exception:
        # T039: Generic fallback
        logger.exception("Unexpected error in agent")
        return AgentResponse(
            text="Something went wrong on my end. Please try again.",
            tool_calls=[]
        )


# =============================================================================
# Module Exports (T012, T041, T042)
# =============================================================================

__all__ = [
    # Data classes
    "ToolCallRecord",
    "AgentResponse",
    "AgentConfig",
    # Main functions
    "run_gemini_agent_safe",
    "run_gemini_agent",
    # Utilities
    "build_contents_from_history",
    "estimate_tokens",
    "get_gemini_client",
    "get_config",
]
