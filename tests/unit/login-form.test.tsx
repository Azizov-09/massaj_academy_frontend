import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/features/authentication/model/auth-context';
import { LoginForm } from '@/features/authentication/ui/login-form';
import LoginPage from '@/pages/auth/login-page';
import { ToastProvider } from '@/shared/ui';

function renderLoginPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>
            <LoginPage />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe('LoginPage & LoginForm', () => {
  it('renders MASSAJ ACADEMY branding and required login elements without registration or forgot-password links', () => {
    renderLoginPage();

    expect(screen.getAllByText('MASSAJ ACADEMY').length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'Xush kelibsiz' })).toBeInTheDocument();
    expect(screen.getByLabelText('Telefon raqami')).toBeInTheDocument();
    expect(screen.getByLabelText('Parol')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Kirish' })).toBeInTheDocument();

    expect(screen.queryByText(/ro‘yxatdan o‘tish/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /parolni unutdingizmi/i })).not.toBeInTheDocument();
  });

  it('toggles password visibility via accessible button', () => {
    render(<LoginForm />);

    const passwordInput = screen.getByLabelText('Parol') as HTMLInputElement;
    const toggleBtn = screen.getByRole('button', { name: 'Parolni ko‘rsatish' });

    expect(passwordInput.type).toBe('password');
    fireEvent.click(toggleBtn);
    expect(passwordInput.type).toBe('text');
    expect(screen.getByRole('button', { name: 'Parolni yashirish' })).toBeInTheDocument();
  });

  it('shows Uzbek validation errors on invalid submission', async () => {
    render(<LoginForm />);

    fireEvent.click(screen.getByRole('button', { name: 'Kirish' }));

    expect(
      await screen.findByText('Telefon raqamini to‘liq kiriting (+998 XX XXX XX XX)'),
    ).toBeInTheDocument();
    expect(await screen.findByText('Parolni kiriting')).toBeInTheDocument();
  });

  it('masks pasted phone input and submits normalized E.164 payload', async () => {
    const onSubmitPayload = vi.fn();
    render(<LoginForm onSubmitPayload={onSubmitPayload} />);

    const phoneInput = screen.getByLabelText('Telefon raqami') as HTMLInputElement;
    const passwordInput = screen.getByLabelText('Parol');

    fireEvent.change(phoneInput, { target: { value: '998901234567' } });
    expect(phoneInput.value).toBe('+998 90 123 45 67');

    fireEvent.change(passwordInput, { target: { value: 'SecretPass123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Kirish' }));

    await waitFor(() => {
      expect(onSubmitPayload).toHaveBeenCalledWith({
        phone: '+998901234567',
        password: 'SecretPass123',
      });
    });
  });

  it('shows API notice when submitted without backend OpenAPI integration', async () => {
    render(<LoginForm />);

    fireEvent.change(screen.getByLabelText('Telefon raqami'), {
      target: { value: '901234567' },
    });
    fireEvent.change(screen.getByLabelText('Parol'), {
      target: { value: 'SecretPass123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Kirish' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/docs\/openapi\.json/);
  });
});
