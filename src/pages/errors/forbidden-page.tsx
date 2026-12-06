import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router';
import { ROUTES } from '@/shared/constants/routes';
import { BrandLogo, Button, Card, CardContent } from '@/shared/ui';

export default function ForbiddenPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="mb-6">
        <BrandLogo size="md" />
      </div>
      <Card className="w-full max-w-md text-center">
        <CardContent className="space-y-5 pt-8 pb-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-danger-light text-danger">
            <ShieldAlert className="h-7 w-7" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-semibold text-primary-text">403 — Ruxsat berilmagan</p>
            <h1 className="text-2xl font-bold text-text-primary">Ushbu sahifaga ruxsat yo‘q</h1>
            <p className="text-sm leading-relaxed text-text-secondary">
              Sizda bu bo‘lim yoki darslikni ko‘rish uchun yetarli ruxsat mavjud emas.
            </p>
          </div>
          <Button asChild className="w-full">
            <Link to={ROUTES.LOGIN}>Kirish sahifasiga qaytish</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
