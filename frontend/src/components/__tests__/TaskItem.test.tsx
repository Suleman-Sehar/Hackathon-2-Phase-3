import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TaskItem from '../TaskItem'

// toast is mocked globally in jest.setup.js

describe('TaskItem', () => {
  const mockTask = {
    id: 1,
    title: 'Test Task',
    description: 'Test Description',
    completed: false,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  }

  const mockOnToggle = jest.fn()
  const mockOnDelete = jest.fn()
  const mockOnEdit = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders task title and description', () => {
    render(
      <TaskItem
        task={mockTask}
        onToggle={mockOnToggle}
        onDelete={mockOnDelete}
        onEdit={mockOnEdit}
      />
    )

    expect(screen.getByText('Test Task')).toBeInTheDocument()
    expect(screen.getByText('Test Description')).toBeInTheDocument()
  })

  it('renders task without description', () => {
    const taskWithoutDesc = { ...mockTask, description: null }
    render(
      <TaskItem
        task={taskWithoutDesc}
        onToggle={mockOnToggle}
        onDelete={mockOnDelete}
        onEdit={mockOnEdit}
      />
    )

    expect(screen.getByText('Test Task')).toBeInTheDocument()
    expect(screen.queryByText('Test Description')).not.toBeInTheDocument()
  })

  it('applies strike-through style to completed task title', () => {
    const completedTask = { ...mockTask, completed: true }
    render(
      <TaskItem
        task={completedTask}
        onToggle={mockOnToggle}
        onDelete={mockOnDelete}
        onEdit={mockOnEdit}
      />
    )

    const titleElement = screen.getByText('Test Task')
    expect(titleElement).toHaveClass('line-through')
  })

  it('calls onToggle when toggle button is clicked', async () => {
    const user = userEvent.setup()
    render(
      <TaskItem
        task={mockTask}
        onToggle={mockOnToggle}
        onDelete={mockOnDelete}
        onEdit={mockOnEdit}
      />
    )

    const toggleButton = screen.getByRole('button', { name: /mark "test task" as completed/i })
    await user.click(toggleButton)

    expect(mockOnToggle).toHaveBeenCalledWith(mockTask.id)
  })

  it('toggle aria-label reflects completion status', () => {
    const { rerender } = render(
      <TaskItem
        task={mockTask}
        onToggle={mockOnToggle}
        onDelete={mockOnDelete}
        onEdit={mockOnEdit}
      />
    )

    expect(
      screen.getByRole('button', { name: /mark "test task" as completed/i })
    ).toBeInTheDocument()

    const completedTask = { ...mockTask, completed: true }
    rerender(
      <TaskItem
        task={completedTask}
        onToggle={mockOnToggle}
        onDelete={mockOnDelete}
        onEdit={mockOnEdit}
      />
    )

    expect(
      screen.getByRole('button', { name: /mark "test task" as pending/i })
    ).toBeInTheDocument()
  })

  it('shows edit button', () => {
    render(
      <TaskItem
        task={mockTask}
        onToggle={mockOnToggle}
        onDelete={mockOnDelete}
        onEdit={mockOnEdit}
      />
    )

    expect(screen.getByRole('button', { name: /edit task: test task/i })).toBeInTheDocument()
  })

  it('shows delete button', () => {
    render(
      <TaskItem
        task={mockTask}
        onToggle={mockOnToggle}
        onDelete={mockOnDelete}
        onEdit={mockOnEdit}
      />
    )

    expect(screen.getByRole('button', { name: /delete task: test task/i })).toBeInTheDocument()
  })

  it('calls onDelete when delete button is clicked', async () => {
    const user = userEvent.setup()
    render(
      <TaskItem
        task={mockTask}
        onToggle={mockOnToggle}
        onDelete={mockOnDelete}
        onEdit={mockOnEdit}
      />
    )

    const deleteButton = screen.getByRole('button', { name: /delete task: test task/i })
    await user.click(deleteButton)

    expect(mockOnDelete).toHaveBeenCalledWith(mockTask.id)
  })

  it('calls onEdit when edit button is clicked', async () => {
    const user = userEvent.setup()
    render(
      <TaskItem
        task={mockTask}
        onToggle={mockOnToggle}
        onDelete={mockOnDelete}
        onEdit={mockOnEdit}
      />
    )

    const editButton = screen.getByRole('button', { name: /edit task: test task/i })
    await user.click(editButton)

    expect(mockOnEdit).toHaveBeenCalledWith(mockTask)
  })

  it('disables all controls when isLoading is true', () => {
    render(
      <TaskItem
        task={mockTask}
        onToggle={mockOnToggle}
        onDelete={mockOnDelete}
        onEdit={mockOnEdit}
        isLoading={true}
      />
    )

    const toggleButton = screen.getByRole('button', { name: /mark "test task" as completed/i })
    const editButton = screen.getByRole('button', { name: /edit task: test task/i })
    const deleteButton = screen.getByRole('button', { name: /delete task: test task/i })

    expect(toggleButton).toBeDisabled()
    expect(editButton).toBeDisabled()
    expect(deleteButton).toBeDisabled()
  })

  it('applies reduced opacity when loading', () => {
    const { container } = render(
      <TaskItem
        task={mockTask}
        onToggle={mockOnToggle}
        onDelete={mockOnDelete}
        onEdit={mockOnEdit}
        isLoading={true}
      />
    )

    const taskCard = container.firstChild as HTMLElement
    expect(taskCard).toHaveClass('opacity-60')
  })

  it('has proper ARIA labels for accessibility', () => {
    render(
      <TaskItem
        task={mockTask}
        onToggle={mockOnToggle}
        onDelete={mockOnDelete}
        onEdit={mockOnEdit}
      />
    )

    const toggleButton = screen.getByRole('button', { name: /mark "test task" as completed/i })
    const editButton = screen.getByRole('button', { name: /edit task: test task/i })
    const deleteButton = screen.getByRole('button', { name: /delete task: test task/i })

    expect(toggleButton).toHaveAttribute('aria-label')
    expect(editButton).toHaveAttribute('aria-label')
    expect(deleteButton).toHaveAttribute('aria-label')
  })

  it('renders priority and category badges when present', () => {
    const taskWithMeta = { ...mockTask, priority: 'High', category: 'Work' }
    render(
      <TaskItem
        task={taskWithMeta}
        onToggle={mockOnToggle}
        onDelete={mockOnDelete}
        onEdit={mockOnEdit}
      />
    )

    expect(screen.getByText('High')).toBeInTheDocument()
    expect(screen.getByText('Work')).toBeInTheDocument()
  })
})