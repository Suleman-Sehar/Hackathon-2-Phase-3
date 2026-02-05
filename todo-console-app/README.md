# 📝 Todo Console App

A sophisticated, user-friendly command-line todo manager built with Python, featuring rich styling and typewriter effects for an enhanced user experience.

## ✨ Features

- **Add Tasks** - Create new tasks with title and description
- **View Tasks** - See all tasks with status indicators in a formatted table
- **Update Tasks** - Modify existing task details
- **Mark Complete/Incomplete** - Toggle task completion status
- **Delete Tasks** - Remove tasks with confirmation prompt
- **Rich UI** - Enhanced interface with colors, panels, and typewriter effects
- **Input Validation** - Comprehensive validation and error handling
- **Menu-Driven Interface** - Intuitive navigation with clear options

## 🛠️ Prerequisites

- Python 3.13+
- UV package manager
- Rich library (automatically installed)

## 🚀 Setup

1. **Install UV (if not already installed):**
   ```bash
   curl -LsSf https://astral.sh/uv/install.sh | sh
   ```

2. **Navigate to the project directory:**
   ```bash
   cd todo-console-app
   ```

3. **Create and activate virtual environment:**
   ```bash
   # Create virtual environment
   uv venv

   # Activate virtual environment
   # On Linux/macOS/WSL:
   source .venv/bin/activate

   # On Windows (PowerShell):
   .venv\Scripts\Activate.ps1

   # On Windows (CMD):
   .venv\Scripts\activate.bat
   ```

4. **Install dependencies:**
   ```bash
   uv pip install -r requirements.txt
   # Or if using pyproject.toml:
   uv sync
   ```

## ▶️ Running the Application

1. **Ensure virtual environment is activated:**
   ```bash
   source .venv/bin/activate  # On Linux/macOS/WSL
   # Or
   .venv\Scripts\Activate.ps1  # On Windows (PowerShell)
   ```

2. **Navigate to the src directory and run the application:**
   ```bash
   cd src
   python main.py
   ```

3. **Follow the interactive menu:**
   - 📌 **Add Task** - Create new tasks
   - 📋 **View Tasks** - Display all tasks
   - ✏️ **Update Task** - Modify existing tasks
   - ✅ **Mark Complete/Incomplete** - Toggle task status
   - 🗑️ **Delete Task** - Remove tasks with confirmation
   - 🚪 **Exit** - Close the application

## 🏗️ Architecture

The application follows a clean three-layer architecture:

### **Data Layer** (`task_manager.py`)
- In-memory task storage
- CRUD operations for tasks
- Input validation and error handling

### **Presentation Layer** (`ui.py`)
- Rich UI with colors and panels
- Typewriter effects for text
- User input handling
- Formatted task display

### **Application Layer** (`main.py`)
- Menu routing and control flow
- Business logic coordination
- Error handling and recovery

## 🎨 UI Features

- **Rich Styling** - Colorful interface with rich library
- **Typewriter Effects** - Animated text display
- **Panels** - Organized content presentation
- **Emojis** - Visual enhancement for menu options
- **Color-Coded Messages** - Green for success, red for errors, blue for info

## 🧪 Testing

All functionality is thoroughly tested:
- Input validation for titles (1-200 characters)
- Description validation (0-1000 characters)
- Task ID validation and error handling
- Menu navigation and routing
- Confirmation prompts for destructive operations

## 📁 Project Structure

```
todo-console-app/
├── src/
│   ├── __init__.py
│   ├── main.py          # Application entry point and main loop
│   ├── task_manager.py  # Core task operations and storage
│   └── ui.py            # Rich UI components and interactions
├── .gitignore
├── .python-version      # Python version specification
├── pyproject.toml       # UV project configuration
├── README.md            # This file
└── venv/                # Virtual environment (excluded from Git)
```

## 📄 License

This project is part of a learning exercise and is provided as-is for educational purposes.