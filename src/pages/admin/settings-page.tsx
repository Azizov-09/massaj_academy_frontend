import { Settings } from 'lucide-react';
import { useAuth } from '@/features/authentication/model/auth-context';
import { formatUzPhoneDisplay } from '@/shared/lib/format';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui';

export default function AdminSettingsPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] bg-primary-light text-primary-text">
            <Settings className="h-5 w-5" aria-hidden="true" />
          </div>
          <CardTitle className="text-lg">Administrator profili</CardTitle>
          <CardDescription>
            To‘liq sozlamalar va parolni yangilash bo‘limi keyingi bosqichda faollashtiriladi.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-text-secondary">Ism va familiya</p>
            <p className="text-sm font-semibold text-text-primary">
              {user ? `${user.firstName} ${user.lastName}` : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-text-secondary">Telefon raqami</p>
            <p className="text-sm font-semibold text-text-primary">
              {user ? formatUzPhoneDisplay(user.phone) : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-text-secondary">Rol</p>
            <p className="text-sm font-semibold text-text-primary">Administrator</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
