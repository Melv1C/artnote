import { Activity, Shield, Users } from 'lucide-react';

import { StatCard } from '@/components/stat-card';
import type { fetchUserStats } from '@/features/user-management/actions/user-queries';
import { plural } from '@/lib/text/plural';

export function UserStatsOverview({ stats }: { stats: ReturnType<typeof fetchUserStats> }) {
  return (
    <div className="grid gap-4 @xl:grid-cols-3">
      <StatCard title="Comptes" icon={Users} data={stats} value={s => s.total} />
      <StatCard title="Administrateurs" icon={Shield} data={stats} value={s => s.admins} />
      <StatCard
        title="Nouveaux cette semaine"
        icon={Activity}
        data={stats}
        value={s => s.newThisWeek}
        subtitle={s =>
          s.newLastWeek === 0
            ? 'Aucune inscription la semaine dernière'
            : `${plural(s.newLastWeek, 'inscription')} la semaine dernière`
        }
      />
    </div>
  );
}
