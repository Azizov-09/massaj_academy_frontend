import { BookOpenCheck, ShieldCheck, Video } from 'lucide-react';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { getHomeRouteForRole } from '@/app/router/route-guards';
import { useAuth } from '@/features/authentication/model/auth-context';
import type { NormalizedLoginPayload } from '@/features/authentication/model/login-schema';
import { LoginForm } from '@/features/authentication/ui/login-form';
import { getErrorMessage } from '@/shared/api/errors';
import {
  BrandLogo,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui';

const PLATFORM_HIGHLIGHTS = [
  {
    icon: Video,
    title: 'Amaliy videodarsliklar',
    description: 'Tizimli bo‘limlarga ajratilgan professional tibbiy massaj mashg‘ulotlari.',
  },
  {
    icon: BookOpenCheck,
    title: 'Shaxsiy o‘quv dasturi',
    description: 'Siz uchun biriktirilgan darsliklar va o‘rganish jarayonini qulay kuzatish.',
  },
  {
    icon: ShieldCheck,
    title: 'Xavfsiz kirish tizimi',
    description: 'Faqat akademiya tomonidan tasdiqlangan o‘quvchilar va mutaxassislar uchun.',
  },
] as const;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [authError, setAuthError] = useState<string | null>(null);

  const handleLogin = async (payload: NormalizedLoginPayload) => {
    setAuthError(null);
    try {
      const authenticatedUser = await login(payload);
      const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
      const roleHome = getHomeRouteForRole(authenticatedUser.role);

      if (
        fromPath &&
        ((authenticatedUser.role === 'ADMIN' && fromPath.startsWith('/admin')) ||
          (authenticatedUser.role === 'USER' &&
            (fromPath.startsWith('/learning') || fromPath === '/profile')))
      ) {
        navigate(fromPath, { replace: true });
        return;
      }

      navigate(roleHome, { replace: true });
    } catch (error) {
      setAuthError(getErrorMessage(error));
    }
  };

  return (
    <main className="min-h-screen bg-background px-4 py-8 sm:px-6 lg:flex lg:items-center lg:justify-center lg:px-8">
      <div className="mx-auto grid w-full max-w-5xl items-center gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Desktop left branding panel */}
        <section
          aria-label="Platforma haqida"
          className="hidden lg:col-span-6 lg:flex lg:flex-col lg:justify-between lg:space-y-8"
        >
          <div className="space-y-6">
            <BrandLogo size="lg" subtitle="Tibbiy massaj ta’lim platformasi" />

            <div className="space-y-3">
              <h1 className="text-3xl leading-tight font-bold tracking-tight text-text-primary">
                Professional tibbiy massaj ko‘nikmalarini tizimli o‘rganing
              </h1>
              <p className="text-base leading-relaxed text-text-secondary">
                Amaliy videodarsliklar, bosqichma-bosqich texnikalar va o‘quv jarayonini boshqarish
                uchun yagona ta’lim muhiti.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {PLATFORM_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-[var(--radius-card)] border border-border bg-surface p-4 shadow-xs"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-primary-light text-primary-text">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-0.5">
                    <h2 className="text-sm font-semibold text-text-primary">{item.title}</h2>
                    <p className="text-xs leading-relaxed text-text-secondary">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Login card (centered on mobile, right column on desktop) */}
        <section className="mx-auto w-full max-w-md lg:col-span-6 lg:max-w-none">
          <div className="mb-6 flex justify-center lg:hidden">
            <BrandLogo size="md" subtitle="Tibbiy massaj ta’lim platformasi" />
          </div>

          <Card className="border-border bg-surface">
            <CardHeader className="space-y-2 pb-5">
              <div className="inline-flex w-fit items-center rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary-text">
                Shaxsiy kabinet
              </div>
              <CardTitle className="text-2xl">Xush kelibsiz</CardTitle>
              <CardDescription>
                Davom etish uchun telefon raqamingiz va parolingizni kiriting.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <LoginForm onSubmitPayload={handleLogin} externalError={authError} />
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
