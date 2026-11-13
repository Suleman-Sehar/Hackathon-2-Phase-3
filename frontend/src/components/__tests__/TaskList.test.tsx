import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TaskList from '../TaskList'
import { toast } from 'react-hot-toast'
import { fetchTasks, deleteTask, toggleTaskCompletion, createTask } from '@/lib/api'

// toast is mocked globally in jest.setup.js

// Mock the API layer
jest.mock('@/lib/api', () => ({
  fetchTasks: jest.fn(),
  deleteTask: jest.fn(),
  toggleTaskCompletion: jest.fn(),
  createTask: jest.fn(),
}))

// Mock TaskItem component to simplify testing
jest.mock('../TaskItem', () => {
  return function MockTaskItem({ task, onToggle, onDelete, isLoading }: {
    task: { id: number; title: string; completed: boolean };
    onToggle: (id: number) => void;
    onDelete: (id: number) => void;
    onEdit?: (task: unknown) => void;
    isLoading?: boolean;
  }) {
    return (
      <div data-testid={`task-${task.id}`}>
        <span>{task.title}</span>
        <button onClick={() => onToggle(task.id)}>Toggle</button>
        <button onClick={() => onDelete(task.id)}>Delete</button>
        {isLoading && <span>Loading...</span>}
      </div>
    )
  }
})

const mockTasks = [
  {
    id: 1,
    title: 'Task 1',
    description: 'Description 1',
    completed: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 2,
    title: 'Task 2',
    description: 'Description 2',
    completed: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 3,
    title: 'Task 3',
    description: 'Description 3',
    completed: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
]

describe('TaskList', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(fetchTasks as jest.Mock).mockResolvedValue({ data: mockTasks })
    ;(deleteTask as jest.Mock).mockResolvedValue({ data: {} })
    ;(toggleTaskCompletion as jest.Mock).mockResolvedValue({ data: { ...mockTasks[0], completed: true } })
    ;(createTask as jest.Mock).mockResolvedValue({ data: mockTasks[0] })
  })

  it('renders empty state when no tasks', async () => {
    ;(fetchTasks as jest.Mock).mockResolvedValue({ data: [] })
    render(<TaskList />)

    expect(await screen.findByText(/no tasks yet/i)).toBeInTheDocument()
  })

  it('renders all tasks', async () => {
    render(<TaskList />)

    expect(await screen.findByTestId('task-1')).toBeInTheDocument()
    expect(screen.getByTestId('task-2')).toBeInTheDocument()
    expect(screen.getByTestId('task-3')).toBeInTheDocument()
  })

  it('shows error toast when loading tasks fails', async () => {
    ;(fetchTasks as jest.Mock).mockRejectedValue(new Error('Network error'))
    render(<TaskList />)

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to load tasks')
    })
  })

  it('successfully toggles task completion', async () => {
    const user = userEvent.setup()
    ;(toggleTaskCompletion as jest.Mock).mockResolvedValueOnce({ data: { ...mockTasks[0], completed: true } })

    render(<TaskList />)

    const toggleButton = (await screen.findAllByText('Toggle'))[0]
    await user.click(toggleButton)

    await waitFor(() => {
      expect(toggleTaskCompletion).toHaveBeenCalledWith(1)
      expect(toast.success).toHaveBeenCalledWith('Task completed')
    })
  })

  it('shows pending toast when unmarking task', async () => {
    const user = userEvent.setup()
    ;(toggleTaskCompletion as jest.Mock).mockResolvedValueOnce({ data: { ...mockTasks[1], completed: false } })

    render(<TaskList />)

    const toggleButton = (await screen.findAllByText('Toggle'))[1]
    await user.click(toggleButton)

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Task marked as pending')
    })
  })

  it('rolls back / shows error when toggle fails', async () => {
    const user = userEvent.setup()
    ;(toggleTaskCompletion as jest.Mock).mockResolvedValueOnce({ error: 'Failed to update task' })

    render(<TaskList />)

    const toggleButton = (await screen.findAllByText('Toggle'))[0]
    await user.click(toggleButton)

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to update task')
    })
  })

  it('successfully deletes a task', async () => {
    const user = userEvent.setup()
    window.confirm = jest.fn(() => true)

    render(<TaskList />)

    const deleteButton = (await screen.findAllByText('Delete'))[0]
    await user.click(deleteButton)

    await waitFor(() => {
      expect(deleteTask).toHaveBeenCalledWith(1)
      expect(toast.success).toHaveBeenCalledWith('Task deleted')
    })
  })

  it('does not delete task if confirmation is cancelled', async () => {
    const user = userEvent.setup()
    window.confirm = jest.fn(() => false)

    render(<TaskList />)

    const deleteButton = (await screen.findAllByText('Delete'))[0]
    await user.click(deleteButton)

    expect(deleteTask).not.toHaveBeenCalled()
  })

  it('adds a task via quick add', async () => {
    const user = userEvent.setup()
    ;(createTask as jest.Mock).mockResolvedValueOnce({ data: mockTasks[0] })

    render(<TaskList />)

    const quickAdd = await screen.findByLabelText(/add a task/i)
    await user.type(quickAdd, 'New Task')

    const addButton = screen.getByRole('button', { name: /^add task$/i })
    await user.click(addButton)

    await waitFor(() => {
      expect(createTask).toHaveBeenCalledWith({ title: 'New Task' })
      expect(toast.success).toHaveBeenCalledWith('Task added')
    })
  })

  it('filters tasks by search query', async () => {
    const user = userEvent.setup()
    render(<TaskList />)

    const search = await screen.findByLabelText(/search tasks/i)
    await user.type(search, 'Task 2')

    await waitFor(() => {
      expect(screen.queryByTestId('task-1')).not.toBeInTheDocument()
      expect(screen.getByTestId('task-2')).toBeInTheDocument()
    })
  })

  it('has a list role for accessibility', async () => {
    render(<TaskList />)

    expect(await screen.findByRole('list', { name: /task list/i })).toBeInTheDocument()
  })
})