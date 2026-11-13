import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Header from '../Header'
import { toast } from 'react-hot-toast'

// toast is mocked globally in jest.setup.js

const mockPush = jest.fn()

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: jest.fn(),
    prefetch: jest.fn(),
    back: jest.fn(),
  }),
  usePathname: () => '/tasks',
}))

describe('Header', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(global.fetch as jest.Mock).mockClear()
    localStorage.setItem('auth-token', 'mock-token')
  })

  const openUserMenu = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(screen.getByRole('button', { name: /user menu/i }))
  }

  it('renders the header with title', () => {
    render(<Header />)

    expect(screen.getByText(/taskflow/i)).toBeInTheDocument()
  })

  it('renders navigation links', () => {
    render(<Header />)

    expect(screen.getAllByText('Tasks').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Chat').length).toBeGreaterThan(0)
  })

  it('renders theme toggle and user menu buttons', () => {
    render(<Header />)

    expect(screen.getByRole('button', { name: /switch to (dark|light) mode/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /user menu/i })).toBeInTheDocument()
  })

  it('opens user menu and shows sign out', async () => {
    const user = userEvent.setup()
    render(<Header />)

    await openUserMenu(user)

    expect(screen.getByRole('button', { name: /sign out/i })).toBeInTheDocument()
  })

  it('successfully logs out user', async () => {
    const user = userEvent.setup()

    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
    })

    render(<Header />)
    await openUserMenu(user)

    const signOutButton = screen.getByRole('button', { name: /sign out/i })
    await user.click(signOutButton)

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/auth/signout',
        expect.objectContaining({ method: 'POST' })
      )
    })

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Signed out')
      expect(mockPush).toHaveBeenCalledWith('/signin')
    })
  })

  it('shows loading state while logging out', async () => {
    const user = userEvent.setup()
    let resolvePromise: (value: unknown) => void

    const fetchPromise = new Promise((resolve) => {
      resolvePromise = resolve
    })

    ;(global.fetch as jest.Mock).mockReturnValueOnce(fetchPromise)

    render(<Header />)
    await openUserMenu(user)

    const signOutButton = screen.getByRole('button', { name: /sign out/i })
    await user.click(signOutButton)

    await waitFor(() => {
      expect(screen.getByText(/signing out/i)).toBeInTheDocument()
    })

    resolvePromise!({ ok: true })

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /sign out/i })).toBeInTheDocument()
    })
  })

  it('disables sign out button while loading', async () => {
    const user = userEvent.setup()
    let resolvePromise: (value: unknown) => void

    const fetchPromise = new Promise((resolve) => {
      resolvePromise = resolve
    })

    ;(global.fetch as jest.Mock).mockReturnValueOnce(fetchPromise)

    render(<Header />)
    await openUserMenu(user)

    const signOutButton = screen.getByRole('button', { name: /sign out/i })
    await user.click(signOutButton)

    await waitFor(() => {
      expect(signOutButton).toBeDisabled()
    })

    resolvePromise!({ ok: true })

    // On success the component navigates away; in tests push is mocked so the
    // button simply remains in its loading (disabled) state.
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Signed out')
    })
  })

  it('handles logout API error gracefully', async () => {
    const user = userEvent.setup()

    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 500,
    })

    render(<Header />)
    await openUserMenu(user)

    const signOutButton = screen.getByRole('button', { name: /sign out/i })
    await user.click(signOutButton)

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Error signing out')
    })
  })

  it('handles network errors gracefully', async () => {
    const user = userEvent.setup()

    ;(global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'))

    render(<Header />)
    await openUserMenu(user)

    const signOutButton = screen.getByRole('button', { name: /sign out/i })
    await user.click(signOutButton)

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Error signing out')
    })

    expect(mockPush).not.toHaveBeenCalled()
  })

  it('redirects to signin page on successful logout', async () => {
    const user = userEvent.setup()

    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
    })

    render(<Header />)
    await openUserMenu(user)

    const signOutButton = screen.getByRole('button', { name: /sign out/i })
    await user.click(signOutButton)

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/signin')
    })
  })

  it('has proper styling for header', () => {
    const { container } = render(<Header />)

    const header = container.querySelector('header')
    expect(header).toBeInTheDocument()
    expect(header).toHaveClass('sticky')
  })

  it('has proper ARIA labels for accessibility', () => {
    render(<Header />)

    const userMenuButton = screen.getByRole('button', { name: /user menu/i })
    expect(userMenuButton).toHaveAttribute('aria-label')
  })

  it('prevents multiple logout requests', async () => {
    const user = userEvent.setup()
    let resolvePromise: (value: unknown) => void

    const fetchPromise = new Promise((resolve) => {
      resolvePromise = resolve
    })

    ;(global.fetch as jest.Mock).mockReturnValue(fetchPromise)

    render(<Header />)
    await openUserMenu(user)

    const signOutButton = screen.getByRole('button', { name: /sign out/i })

    // Click multiple times quickly
    await user.click(signOutButton)
    await user.click(signOutButton)
    await user.click(signOutButton)

    // Should only make one API call
    expect(global.fetch).toHaveBeenCalledTimes(1)

    resolvePromise!({ ok: true })
  })

  it('shows loading text when logging out', async () => {
    const user = userEvent.setup()
    let resolvePromise: (value: unknown) => void

    const fetchPromise = new Promise((resolve) => {
      resolvePromise = resolve
    })

    ;(global.fetch as jest.Mock).mockReturnValueOnce(fetchPromise)

    render(<Header />)
    await openUserMenu(user)

    const signOutButton = screen.getByRole('button', { name: /sign out/i })
    await user.click(signOutButton)

    await waitFor(() => {
      expect(screen.getByText(/signing out/i)).toBeInTheDocument()
    })

    resolvePromise!({ ok: true })
  })
})