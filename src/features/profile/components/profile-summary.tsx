import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { USER_ROLE_LABELS } from '@/features/user-management/lib/user-accounts';
import { formatCount, formatShortDate } from '@/lib/text/format';
import type { User } from '@/schemas/user/user';
import { useProfileStats } from '../hooks/use-profile-stats';
import { AvatarUpload } from './avatar-upload';

/** The profile's picture, role and dates, and for a writer their notice figures. */
export function ProfileSummary({ user, showStats }: { user: User; showStats: boolean }) {
  const stats = useProfileStats({ enabled: showStats });

  return (
    <div
      className={
        showStats ? 'lg:col-span-1' : 'flex items-center justify-center min-h-[60vh] w-full'
      }
    >
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Photo de profil</CardTitle>
          <CardDescription>Votre photo apparaîtra sur vos notices publiées</CardDescription>
        </CardHeader>
        <CardContent>
          <AvatarUpload user={user} />

          <div className="mt-6 space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Rôle</span>
              <span className="text-sm font-medium">{USER_ROLE_LABELS[user.role]}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Membre depuis</span>
              <span className="text-sm">{formatShortDate(user.createdAt)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Email vérifié</span>
              <span className="text-sm">{user.emailVerified ? 'Oui' : 'Non'}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {showStats && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Mes statistiques</CardTitle>
            <CardDescription>Aperçu de votre activité sur la plateforme</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">
                  {stats.data ? formatCount(stats.data.published) : '—'}
                </div>
                <p className="text-sm text-muted-foreground">Notices publiées</p>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">
                  {stats.data ? formatCount(stats.data.views) : '—'}
                </div>
                <p className="text-sm text-muted-foreground">Vues totales</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
