import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TaskForm from '../TaskForm'
import { toast } from 'react-hot-toast'
import { createTask } from '@/lib/api'

// toast is mocked globally in jest.setup.js

// Mock the API layer
jest.mock('@/lib/api', () => ({
  createTask: jest.fn(),
}))

const mockCreateTask = createTask as jest.Mock

describe('TaskForm', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    // jsdom does not implement navigation; stub reload
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...window.location, reload: jest.fn() },
    })
  })

  it('renders the form with title and description inputs', () => {
    render(<TaskForm />)

    expect(screen.getByLabelText(/title/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/description/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /create new task/i })).toBeInTheDocument()
  })

  it('shows character counters for title and description', () => {
    render(<TaskForm />)

    expect(screen.getByText(/0\/200/)).toBeInTheDocument()
    expect(screen.getByText(/0\/1000/)).toBeInTheDocument()
  })

  it('updates character counters as user types', async () => {
    const user = userEvent.setup()
    render(<TaskForm />)

    const titleInput = screen.getByLabelText(/title/i)
    await user.type(titleInput, 'Test Task')

    await waitFor(() => {
      expect(screen.getByText(/9\/200/)).toBeInTheDocument()
    })
  })

  it('successfully creates a task', async () => {
    const user = userEvent.setup()
    const mockTask = {
      id: 1,
      title: 'Test Task',
      description: 'Test Description',
      completed: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    mockCreateTask.mockResolvedValueOnce({ data: mockTask })

    render(<TaskForm />)

    const titleInput = screen.getByLabelText(/title/i)
    const descriptionInput = screen.getByLabelText(/description/i)
    const submitButton = screen.getByRole('button', { name: /create new task/i })

    await user.type(titleInput, 'Test Task')
    await user.type(descriptionInput, 'Test Description')
    await user.click(submitButton)

    await waitFor(() => {
      expect(mockCreateTask).toHaveBeenCalledWith({
        title: 'Test Task',
        description: 'Test Description',
      })
    })

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Task created successfully!')
    })

    // Form should be cleared
    expect(titleInput).toHaveValue('')
    expect(descriptionInput).toHaveValue('')
  })

  it('shows error toast when title is empty', async () => {
    render(<TaskForm />)

    const form = document.querySelector('form') as HTMLFormElement
    fireEvent.submit(form)

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Title is required')
    })

    expect(mockCreateTask).not.toHaveBeenCalled()
  })

  it('shows error toast when title exceeds 200 characters', async () => {
    render(<TaskForm />)

    const titleInput = screen.getByLabelText(/title/i) as HTMLInputElement
    // fireEvent.change bypasses the maxLength attribute so we can exceed 200
    fireEvent.change(titleInput, { target: { value: 'a'.repeat(201) } })

    const form = document.querySelector('form') as HTMLFormElement
    fireEvent.submit(form)

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Title must be 200 characters or less')
    })

    expect(mockCreateTask).not.toHaveBeenCalled()
  })

  it('shows error toast when description exceeds 1000 characters', async () => {
    const user = userEvent.setup()
    render(<TaskForm />)

    const titleInput = screen.getByLabelText(/title/i)
    const descriptionInput = screen.getByLabelText(/description/i) as HTMLTextAreaElement
    const longDescription = 'a'.repeat(1001)

    await user.type(titleInput, 'Valid Title')
    fireEvent.change(descriptionInput, { target: { value: longDescription } })

    const submitButton = screen.getByRole('button', { name: /create new task/i })
    await user.click(submitButton)

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Description must be 1000 characters or less')
    })

    expect(mockCreateTask).not.toHaveBeenCalled()
  })

  it('handles API errors gracefully', async () => {
    const user = userEvent.setup()
    mockCreateTask.mockResolvedValueOnce({ error: 'Failed to create task' })

    render(<TaskForm />)

    const titleInput = screen.getByLabelText(/title/i)
    await user.type(titleInput, 'Test Task')

    const submitButton = screen.getByRole('button', { name: /create new task/i })
    await user.click(submitButton)

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to create task')
    })
  })

  it('shows loading state while creating task', async () => {
    const user = userEvent.setup()
    let resolvePromise: (value: unknown) => void

    const promise = new Promise((resolve) => {
      resolvePromise = resolve
    })

    mockCreateTask.mockReturnValueOnce(promise)

    render(<TaskForm />)

    const titleInput = screen.getByLabelText(/title/i)
    await user.type(titleInput, 'Test Task')

    const submitButton = screen.getByRole('button', { name: /create new task/i })
    await user.click(submitButton)

    // Button should show loading state
    await waitFor(() => {
      expect(screen.getByText(/creating/i)).toBeInTheDocument()
    })

    // Resolve the promise
    resolvePromise!({
      data: {
        id: 1,
        title: 'Test Task',
        completed: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    })

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /create new task/i })).toBeInTheDocument()
    })
  })

  it('disables submit button when loading', async () => {
    const user = userEvent.setup()
    let resolvePromise: (value: unknown) => void

    const promise = new Promise((resolve) => {
      resolvePromise = resolve
    })

    mockCreateTask.mockReturnValueOnce(promise)

    render(<TaskForm />)

    const titleInput = screen.getByLabelText(/title/i)
    await user.type(titleInput, 'Test Task')

    const submitButton = screen.getByRole('button', { name: /create new task/i })
    await user.click(submitButton)

    await waitFor(() => {
      expect(submitButton).toBeDisabled()
    })

    resolvePromise!({
      data: {
        id: 1,
        title: 'Test Task',
        completed: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    })

    await waitFor(() => {
      expect(submitButton).not.toBeDisabled()
    })
  })

  it('has proper ARIA labels for accessibility', () => {
    render(<TaskForm />)

    const titleInput = screen.getByLabelText(/title/i)
    const descriptionInput = screen.getByLabelText(/description/i)

    expect(titleInput).toHaveAttribute('id')
    expect(descriptionInput).toHaveAttribute('id')
  })
})