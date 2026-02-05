"""
Main Application Module

This module contains the main application loop and menu routing.
"""

from typing import Optional
import sys
from task_manager import (
    add_task, get_all_tasks, get_task_by_id,
    update_task, toggle_complete, delete_task
)
from ui import (
    display_menu, get_menu_choice, display_tasks,
    get_task_input, get_task_id, confirm_action,
    display_error, display_success, display_info, display_welcome, typewriter_print
)


def handle_add_task() -> None:
    """
    Handle adding a new task.
    """
    try:
        title, description = get_task_input()
        task = add_task(title, description)
        display_success(f"Task #{task['id']} added successfully.")
    except ValueError as e:
        display_error(str(e))
    except Exception as e:
        display_error(f"Failed to add task: {str(e)}")


def handle_view_tasks() -> None:
    """
    Handle viewing all tasks.
    """
    try:
        tasks = get_all_tasks()
        display_tasks(tasks)
    except Exception as e:
        display_error(f"Failed to view tasks: {str(e)}")


def handle_update_task() -> None:
    """
    Handle updating an existing task.
    """
    try:
        task_id = get_task_id()
        task = get_task_by_id(task_id)

        if not task:
            display_error("Task not found. Please enter a valid ID.")
            return

        display_info(f"Current title: {task['title']}")
        display_info(f"Current description: {task['description']}")

        typewriter_print("Enter new title (press Enter to keep current):", "bold cyan", 0.03)
        new_title = input().strip()
        typewriter_print("Enter new description (press Enter to keep current):", "bold cyan", 0.03)
        new_description = input().strip()

        # Use None if user pressed Enter without typing anything
        title_update = new_title if new_title else None
        description_update = new_description if new_description else None

        # If both are None, no update is needed
        if title_update is None and description_update is None:
            display_error("No updates provided.")
            return

        updated_task = update_task(task_id, title_update, description_update)
        if updated_task:
            display_success(f"Task #{task_id} updated successfully.")
        else:
            display_error("Task not found. Please enter a valid ID.")
    except ValueError as e:
        display_error(str(e))
    except Exception as e:
        display_error(f"Failed to update task: {str(e)}")


def handle_mark_complete() -> None:
    """
    Handle marking a task as complete/incomplete.
    """
    try:
        task_id = get_task_id()
        task = get_task_by_id(task_id)

        if not task:
            display_error("Task not found. Please enter a valid ID.")
            return

        updated_task = toggle_complete(task_id)
        if updated_task:
            status = "completed" if updated_task["completed"] else "pending"
            display_success(f"Task #{task_id} marked as {status}.")
        else:
            display_error("Task not found. Please enter a valid ID.")
    except Exception as e:
        display_error(f"Failed to mark task: {str(e)}")


def handle_delete_task() -> None:
    """
    Handle deleting a task.
    """
    try:
        task_id = get_task_id()
        task = get_task_by_id(task_id)

        if not task:
            display_error("Task not found. Please enter a valid ID.")
            return

        if confirm_action(f"Are you sure you want to delete task '{task['title']}'?"):
            deleted = delete_task(task_id)
            if deleted:
                display_success(f"Task #{task_id} deleted successfully.")
            else:
                display_error("Task not found. Please enter a valid ID.")
        else:
            display_info("Deletion cancelled.")
    except Exception as e:
        display_error(f"Failed to delete task: {str(e)}")


def main() -> None:
    """
    Main application loop.
    """
    display_welcome()

    while True:
        try:
            display_menu()
            choice = get_menu_choice()

            if choice == 1:
                handle_add_task()
            elif choice == 2:
                handle_view_tasks()
            elif choice == 3:
                handle_update_task()
            elif choice == 4:
                handle_mark_complete()
            elif choice == 5:
                handle_delete_task()
            elif choice == 6:
                typewriter_print("Thank you for using my Todo Console App!", "bold cyan", 0.03)
                sys.exit(0)
            else:
                display_error("Invalid option. Please choose 1-6.")

            # Pause to let user see the result before showing menu again
            typewriter_print("Press Enter to continue...", "bold cyan", 0.03)
            input()

        except KeyboardInterrupt:
            typewriter_print("\n\nThank you for using my Todo Console App!", "bold cyan", 0.03)
            sys.exit(0)
        except Exception as e:
            display_error(f"An unexpected error occurred: {str(e)}")
            typewriter_print("Press Enter to continue...", "bold cyan", 0.03)
            input()


if __name__ == "__main__":
    main()