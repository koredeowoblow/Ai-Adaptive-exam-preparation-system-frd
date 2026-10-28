import { createFileRoute, Link } from '@tanstack/react-router';
import * as React from 'react';
import { AppLayout } from '../shared/components/layout/AppLayout';
import { useDocumentTitle } from '../shared/hooks/useDocumentTitle';
import { useAllAchievements, useMyAchievements } from '../features/achievements/hooks/useAchievements';
import {
  Star,
  Medal,
  Target,
  Zap,
  Award,
  Flame,
  Lock,
  CheckCircle2,
  Trophy,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { Skeleton } from '../shared/components/Skeleton';
import { PageHeader } from '../shared/components/PageHeader';
import { Card } from '../shared/components/Card';
import type { Achievement, StudentAchievement } from '../features/achievements/api/achievement.api';
import { useAuth } from '../features/auth/hooks/useAuth';
import { requireAuth } from '../features/auth/utils/authGuard';

export const Route = createFileRoute('/achievements')({
  beforeLoad: async ({ context }) => {
    return requireAuth(context, {
      allowedRoles: ['student'],
      requireOnboarded: true,
    });
  },
  component: MilestonesRoute,
});

const ICON_MAP: Record<string, React.ReactNode> = {
  star: <Star size={18} />,
  flame: <Flame size={18} />,
  crown: <Award size={18} />,
  award: <Award size={18} />,
  medal: <Medal size={18} />,
  target: <Target size={18} />,
  zap: <Zap size={18} />,
  trophy: <Trophy size={18} />,
};

type CategoryFilter = 'all' | 'streaks' | 'mastery' | 'sessions';

function getBadgeCategory(badge: Achievement): CategoryFilter {
  const text = `${badge.name} ${badge.description} ${badge.icon}`.toLowerCase();
  const condStr = JSON.stringify(badge.condition || {}).toLowerCase();

  if (text.includes('streak') || text.includes('consecutive') || condStr.includes('streak') || badge.icon === 'flame') {
    return 'streaks';
  }
  if (text.includes('mastery') || text.includes('score') || text.includes('elo') || condStr.includes('elo') || badge.icon === 'target') {
    return 'mastery';
  }
  return 'sessions';
}

function MilestonesRoute() {
  useDocumentTitle('Learning Milestones - EduAdapt');
  const { user } = useAuth();

  const [activeCategory, setActiveCategory] = React.useState<CategoryFilter>('all');

  const { data: allAchievements, isLoading: allLoading } = useAllAchievements();
  const { data: myAchievements, isLoading: myLoading } = useMyAchievements();

  const studentUnlockedMap = React.useMemo(() => {
    const map = new Map<string, StudentAchievement>();
    if (myAchievements?.achievements) {
      for (const sa of myAchievements.achievements) {
        if (sa.achievementId?._id) {
          map.set(sa.achievementId._id, sa);
        }
      }
    }
    return map;
  }, [myAchievements]);

  const isLoading = allLoading || myLoading;

  const unlockedCount = myAchievements?.summary?.unlockedCount ?? studentUnlockedMap.size;
  const totalCount = myAchievements?.summary?.totalCount ?? (allAchievements?.length ?? 0);
  const progressPct = myAchievements?.summary?.progressPercentage ?? (totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0);

  // Filtered badges
  const filteredBadges = React.useMemo(() => {
    if (!allAchievements) return [];
    if (activeCategory === 'all') return allAchievements;
    return allAchievements.filter((b) => getBadgeCategory(b) === activeCategory);
  }, [allAchievements, activeCategory]);

  const latestUnlocked = myAchievements?.achievements?.[0];

  return (
    <AppLayout userName={user?.name || 'Student'}>
      <div className="w-full max-w-[1440px] mx-auto space-y-6">
        
        {/* COMPACT PAGE HEADER */}
        <PageHeader
          eyebrow="ACADEMIC HONORS"
          title="Achievements"
          description="Track your mastery milestones, daily practice streaks, and exam preparation badges."
          actions={
            <div className="flex items-center gap-4 bg-surface px-4 py-2 rounded-xl border border-border shadow-sm">
              <div className="text-right">
                <span className="block text-[10px] font-semibold text-text-muted uppercase tracking-wider">
                  Milestones
                </span>
                <span className="font-mono font-bold text-sm text-text-primary">
                  {unlockedCount} <span className="text-xs font-normal text-text-muted">/ {totalCount}</span>
                </span>
              </div>

              <div className="w-px h-7 bg-border" />

              <div className="w-24 space-y-1">
                <div className="flex justify-between text-[11px] font-semibold">
                  <span className="text-text-secondary">Progress</span>
                  <span className="text-primary font-mono">{progressPct}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-surface-raised overflow-hidden border border-border/50">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>
          }
        />

        {/* LATEST UNLOCKED BANNER OR CTA */}
        {!isLoading && (
          latestUnlocked?.achievementId ? (
            <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-primary-light/15 border border-primary/30">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
                  <Sparkles size={16} />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                    Most Recent Milestone
                  </span>
                  <p className="text-xs font-semibold text-text-primary">
                    {latestUnlocked.achievementId.name} • <span className="text-text-secondary font-normal">{latestUnlocked.achievementId.description}</span>
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-mono text-text-muted hidden sm:inline">
                {latestUnlocked.awardedAt ? new Date(latestUnlocked.awardedAt).toLocaleDateString(undefined, { dateStyle: 'medium' }) : 'Unlocked'}
              </span>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-surface-raised border border-border">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
                  <Target size={16} />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                    Start Your Collection
                  </span>
                  <p className="text-xs text-text-secondary">
                    Complete your first adaptive practice session or mock exam to earn your initial milestone badge.
                  </p>
                </div>
              </div>
              <Link
                to="/exam-prep"
                className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 shrink-0"
              >
                <span>Start Practice</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          )
        )}

        {/* CATEGORY FILTER CHIPS */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { id: 'all', label: 'All Badges' },
              { id: 'streaks', label: 'Streaks' },
              { id: 'mastery', label: 'Mastery & Score' },
              { id: 'sessions', label: 'Practice & Drills' },
            ] as const
          ).map((cat) => {
            const isSelected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  isSelected
                    ? 'bg-primary-light/50 border-primary text-text-primary font-semibold shadow-sm'
                    : 'bg-surface border-border text-text-secondary hover:text-text-primary hover:border-border-hover'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* ACHIEVEMENTS GRID */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <Skeleton key={i} className="h-36 rounded-xl" />
            ))}
          </div>
        ) : filteredBadges.length === 0 ? (
          <Card className="text-center py-12 px-6 max-w-md mx-auto">
            <Trophy size={28} className="text-text-muted mx-auto mb-2" />
            <h3 className="text-sm font-semibold text-text-primary mb-1">No Badges in This Category</h3>
            <p className="text-xs text-text-secondary">
              Try selecting another category filter above.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredBadges.map((badge: Achievement) => {
              const studentUnlocked = studentUnlockedMap.get(badge._id);
              const isUnlocked = !!studentUnlocked;

              return (
                <Card
                  key={badge._id}
                  className={`p-4 flex flex-col justify-between transition-all ${
                    isUnlocked
                      ? 'border-border hover:border-primary/50 shadow-sm'
                      : 'border-border/60 bg-surface/50 opacity-60 hover:opacity-80'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Top Row: Icon & Status */}
                    <div className="flex items-center justify-between">
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                          isUnlocked
                            ? 'bg-primary-light text-primary border border-primary/20 shadow-sm'
                            : 'bg-surface-raised text-text-muted border border-border'
                        }`}
                      >
                        {isUnlocked ? (ICON_MAP[badge.icon] ?? <Award size={18} />) : <Lock size={16} />}
                      </div>

                      {isUnlocked ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-success bg-success-light px-2 py-0.5 rounded-full border border-success/20">
                          <CheckCircle2 size={11} strokeWidth={2.5} /> Unlocked
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-text-muted bg-surface-raised px-2 py-0.5 rounded-full border border-border">
                          <Lock size={10} /> Locked
                        </span>
                      )}
                    </div>

                    {/* Name & Description */}
                    <div>
                      <h3 className="text-sm font-semibold text-text-primary mb-1 leading-snug">
                        {badge.name}
                      </h3>
                      <p className="text-xs text-text-secondary leading-relaxed line-clamp-3">
                        {badge.description}
                      </p>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="pt-3 border-t border-border/40 mt-3 flex items-center justify-between text-[11px] text-text-muted font-mono">
                    {isUnlocked && studentUnlocked?.awardedAt ? (
                      <span>Awarded {new Date(studentUnlocked.awardedAt).toLocaleDateString(undefined, { dateStyle: 'short' })}</span>
                    ) : (
                      <span>Progress criteria</span>
                    )}
                    <span className="text-[10px] uppercase font-bold text-text-muted">
                      {getBadgeCategory(badge)}
                    </span>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

      </div>
    </AppLayout>
  );
}

export default MilestonesRoute;
