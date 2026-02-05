"""
User Interface Module

This module handles all user interface operations including:
- Displaying menus
- Getting user input
- Displaying tasks
- Showing error and success messages
"""

import time
import random
from typing import Dict, List, Tuple, Optional
from rich.console import Console
from rich.text import Text
from rich.panel import Panel
from rich.prompt import Prompt


console = Console()


def typewriter_print(text: str, color: str = "white", delay: float = 0.03) -> None:
    """
    Print text with a typewriter effect.

    Args:
        text: The text to print
        color: The color of the text
        delay: The delay between characters (in seconds)
    """
    text_obj = Text(text)
    text_obj.stylize(color)

    for char in text_obj:
        console.print(char, end="", markup=False)
        time.sleep(delay)
    console.print()  # New line at the end


def display_welcome() -> None:
    """
    Display a welcome message with typewriter effect.
    """
    welcome_text = "📝 TODO CONSOLE APP 📝"
    typewriter_print(welcome_text, "bold cyan", 0.05)

    # Display the welcome message inside a panel with title
    console.print(Panel(
        Text("Welcome to your personal task manager!\nManage your tasks with ease and style.", style="bold cyan"),
        title="Welcome",
        border_style="magenta"
    ))


def display_menu() -> None:
    """
    Display the main menu options with styling.
    """
    console.print(Panel(
        Text("Main Menu", style="bold cyan"),
        border_style="magenta"
    ))

    options = [
        ("1. 📌 Add Task", "green"),
        ("2. 📋 View Tasks", "green"),
        ("3. ✏️ Update Task", "green"),
        ("4. ✅ Mark Complete/Incomplete", "green"),
        ("5. 🗑️Delete Task", "green"),  # Improved alignment with spaces
        ("6. 🚪 Exit", "green")
    ]

    for option, color in options:
        typewriter_print(option, color, 0.04)


def get_menu_choice() -> int:
    """
    Get the user's menu choice with styled prompt.

    Returns:
        The selected menu option (1-6)
    """
    while True:
        try:
            typewriter_print("Choose an option (1-6):", "bold yellow", 0.03)
            choice = input().strip()
            if not choice.isdigit():
                display_error("Please enter a number (1-6).")
                continue

            choice_int = int(choice)
            if choice_int < 1 or choice_int > 6:
                display_error("Please choose 1-6.")
                continue

            return choice_int
        except (ValueError, KeyboardInterrupt):
            display_error("Please choose 1-6.")
            continue


def display_tasks(tasks: List[Dict]) -> None:
    """
    Display all tasks in a formatted table.

    Args:
        tasks: List of task dictionaries to display
    """
    if not tasks:
        typewriter_print("No tasks found.", "bold cyan")
        return

    # Print table header
    header = f"{'ID':<3} | {'Status':<8} | {'Title':<20} | {'Description'}"
    typewriter_print(header, "bold white", 0.01)
    typewriter_print("-" * 60, "white", 0.01)


    # Print each task
    for task in tasks:
        status = "complete ✓" if task["completed"] else "pending ○"
        status_color = "green" if task["completed"] else "red"
        title = task["title"][:17] + "..." if len(task["title"]) > 20 else task["title"]
        description = task["description"][:30] + "..." if len(task["description"]) > 30 else task["description"]

        task_line = f"{task['id']:<3} | {status:<8} | {title:<20} | {description}"
        task_text = Text(task_line)
        task_text.stylize(f"cyan", 0, 3)  # ID in cyan
        task_text.stylize(status_color, 6, 8)  # Status in color
        console.print(task_text)


def get_task_input() -> Tuple[str, str]:
    """
    Get task input from the user with styled prompts.

    Returns:
        A tuple containing (title, description)
    """
    typewriter_print("Enter task title:", "bold cyan", 0.03)
    title = input().strip()
    typewriter_print("Enter task description (optional):", "bold cyan", 0.03)
    description = input().strip()

    return title, description


def get_task_id() -> int:
    """
    Get a task ID from the user with styled prompt.

    Returns:
        The task ID entered by the user
    """
    while True:
        try:
            typewriter_print("Enter task ID:", "bold cyan", 0.03)
            task_id = input().strip()
            if not task_id.isdigit():
                display_error("Please enter a number.")
                continue

            return int(task_id)
        except ValueError:
            display_error("Please enter a number.")
            continue


def confirm_action(message: str) -> bool:
    """
    Confirm an action with the user using styled prompt.

    Args:
        message: The confirmation message to display

    Returns:
        True if user confirms, False otherwise
    """
    while True:
        typewriter_print(f"{message} (y/n):", "bold yellow", 0.03)
        response = input().strip().lower()
        if response in ['y', 'yes']:
            return True
        elif response in ['n', 'no']:
            return False
        else:
            display_error("Please enter 'y' for yes or 'n' for no.")


def display_error(message: str) -> None:
    """
    Display an error message with styling.

    Args:
        message: The error message to display
    """
    error_text = Text(f"✗ {message}", style="bold red")
    console.print(error_text)


def display_success(message: str) -> None:
    """
    Display a success message with styling.

    Args:
        message: The success message to display
    """
    success_text = Text(f"✓ {message}", style="bold green")
    console.print(success_text)


def display_info(message: str) -> None:
    """
    Display an info message with styling.

    Args:
        message: The info message to display
    """
    info_text = Text(f"ℹ️  {message}", style="bold blue")
    console.print(info_text)