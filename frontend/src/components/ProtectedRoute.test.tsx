import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ProtectedRoute } from './ProtectedRoute';

// The auth session is controlled per test instead of booting the real provider.
const session = vi.hoisted(() => ({
  state: {
    status: 'authenticated' as 'loading' | 'authenticated' | 'anonymous',
    user: null as { role: 'ADMIN' | 'TOURIST' } | null,
  },
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => session.state,
}));

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<ProtectedRoute admin />}>
          <Route path="/admin" element={<p>admin area</p>} />
        </Route>
        <Route path="/" element={<p>home page</p>} />
        <Route path="/login" element={<p>login page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute', () => {
  it('shows a loader while the session is being restored', () => {
    session.state = { status: 'loading', user: null };
    renderAt('/admin');
    expect(screen.getByText('Restoring your session…')).toBeInTheDocument();
    expect(screen.queryByText('login page')).not.toBeInTheDocument();
  });

  it('redirects anonymous visitors to the login page', () => {
    session.state = { status: 'anonymous', user: null };
    renderAt('/admin');
    expect(screen.getByText('login page')).toBeInTheDocument();
    expect(screen.queryByText('admin area')).not.toBeInTheDocument();
  });

  it('sends non-administrators home instead of into the dashboard', () => {
    session.state = { status: 'authenticated', user: { role: 'TOURIST' } };
    renderAt('/admin');
    expect(screen.getByText('home page')).toBeInTheDocument();
    expect(screen.queryByText('admin area')).not.toBeInTheDocument();
  });

  it('lets administrators through', () => {
    session.state = { status: 'authenticated', user: { role: 'ADMIN' } };
    renderAt('/admin');
    expect(screen.getByText('admin area')).toBeInTheDocument();
    expect(screen.queryByText('login page')).not.toBeInTheDocument();
  });
});
