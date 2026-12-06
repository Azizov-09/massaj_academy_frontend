import { ShieldCheck } from 'lucide-react';
import { useAuth } from '@/features/authentication/model/auth-context';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/shared/ui';

export default function AdminDashboardPage() {
  const { user, logout } = useAuth();

  return (
    <main className="min-h-screen bg-background p-6">
      <Card className="mx-auto max-w-3xl">
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 text-primary-text" aria-hidden="true" />
            <CardTitle>Admin Bosh sahifa</CardTitle>
          </div>
          <Button variant="outline" size="sm" onClick={() => void logout()}>
            Chiqish
          </Button>
        </CardHeader>
        <CardContent className="text-sm text-text-secondary">
          Xush kelibsiz, {user?.firstName} {user?.lastName}.
        </CardContent>
      </Card>
    </main>
  );
}
