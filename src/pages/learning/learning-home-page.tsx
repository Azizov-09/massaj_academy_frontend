import { BookOpen, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useAuth } from '@/features/authentication/model/auth-context';
import { ROUTES } from '@/shared/constants/routes';
import { BrandLogo, Button, Card, CardContent, CardHeader, CardTitle } from '@/shared/ui';

export default function LearningHomePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <BrandLogo size="sm" />
          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-medium text-text-primary sm:inline">
              {user ? `${user.firstName} ${user.lastName}` : ''}
            </span>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Chiqish
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Card>
          <CardHeader>
            <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] bg-primary-light text-primary-text">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle>Assalomu alaykum, {user?.firstName ?? 'O‘quvchi'}!</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-text-secondary">
            <p>Siz o‘quvchi kabinetiga muvaffaqiyatli kirdingiz.</p>
            <p>
              To‘liq o‘quv portali (bo‘limlar, videodarsliklar va himoyalangan video pleer) keyingi
              bosqichlarda ishga tushiriladi.
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
