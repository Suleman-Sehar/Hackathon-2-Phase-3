"""
Task Manager Module

This module handles all task-related operations including:
- Adding new tasks
- Retrieving tasks
- Updating tasks
- Deleting tasks
- Toggling task completion status
"""

from datetime import datetime
from typing import Dict, List, Optional


# In-memory storage
tasks: List[Dict] = []
next_id: int = 1


def add_task(title: str, description: str = "") -> Dict:
    """
    Add a new task with the given title and description.

    Args:
        title: Task title (1-200 characters)
        description: Task description (0-1000 characters, optional)

    Returns:
        Dict containing the created task
    """
    global next_id

    # Validate title
    if not title or not title.strip():
        raise ValueError("Title cannot be empty or whitespace-only")

    if len(title) < 1 or len(title) > 200:
        raise ValueError("Title must be between 1 and 200 characters")

    # Validate description
    if len(description) > 1000:
        raise ValueError("Description must be 1000 characters or less")

    # Create task
    task = {
        "id": next_id,
        "title": title.strip(),
        "description": description.strip(),
        "completed": False,
        "created_at": datetime.now().isoformat()
    }

    tasks.append(task)
    next_id += 1

    return task


def get_all_tasks() -> List[Dict]:
    """
    Get all tasks.

    Returns:
        List of all tasks
    """
    return tasks


def get_task_by_id(task_id: int) -> Optional[Dict]:
    """
    Get a task by its ID.

    Args:
        task_id: The ID of the task to retrieve

    Returns:
        Task dictionary if found, None otherwise
    """
    for task in tasks:
        if task["id"] == task_id:
            return task
    return None


def update_task(task_id: int, title: Optional[str] = None, description: Optional[str] = None) -> Optional[Dict]:
    """
    Update an existing task.

    Args:
        task_id: The ID of the task to update
        title: New title (optional)
        description: New description (optional)

    Returns:
        Updated task dictionary if found, None otherwise
    """
    task = get_task_by_id(task_id)
    if not task:
        return None

    if title is not None:
        # Validate title if provided
        if not title or not title.strip():
            raise ValueError("Title cannot be empty or whitespace-only")

        if len(title) < 1 or len(title) > 200:
            raise ValueError("Title must be between 1 and 200 characters")

        task["title"] = title.strip()

    if description is not None:
        # Validate description if provided
        if len(description) > 1000:
            raise ValueError("Description must be 1000 characters or less")

        task["description"] = description.strip()

    return task


def toggle_complete(task_id: int) -> Optional[Dict]:
    """
    Toggle the completion status of a task.

    Args:
        task_id: The ID of the task to toggle

    Returns:
        Updated task dictionary if found, None otherwise
    """
    task = get_task_by_id(task_id)
    if not task:
        return None

    task["completed"] = not task["completed"]
    return task


def delete_task(task_id: int) -> bool:
    """
    Delete a task by its ID.

    Args:
        task_id: The ID of the task to delete

    Returns:
        True if task was deleted, False if not found
    """
    global tasks
    initial_length = len(tasks)

    tasks = [task for task in tasks if task["id"] != task_id]

    return len(tasks) < initial_length