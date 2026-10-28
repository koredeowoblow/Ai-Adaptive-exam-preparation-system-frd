import * as React from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { AppLayout } from '../shared/components/layout/AppLayout';
import { useDocumentTitle } from '../shared/hooks/useDocumentTitle';
import { useGlobalLeaderboard, useCourseLeaderboard } from '../features/leaderboard/hooks/useLeaderboard';
import { useDepartmentCourses } from '../features/curriculum/hooks/useCurriculum';
import { useAuth } from '../features/auth/hooks/useAuth';
import { Dialog as Modal } from '../shared/components/Dialog';
import { Button } from '../shared/components/Button';
import { Skeleton } from '../shared/components/Skeleton';
import { PageHeader } from '../shared/components/PageHeader';
import { Card } from '../shared/components/Card';
import { SegmentedControl } from '../shared/components/SegmentedControl';
import { Trophy, Medal, Crown, Zap, User, ArrowRight } from 'lucide-react';
import type { LeaderboardEntryData } from '../features/leaderboard/api/leaderboard.api';
import type { Course } from '../types/course.types';
import { requireAuth } from '../features/auth/utils/authGuard';

export const Route = createFileRoute('/leaderboard')({
  beforeLoad: async ({ context }) => {
    return requireAuth(context, {
      allowedRoles: ['student'],
      requireOnboarded: true,
    });
  },
  component: LeaderboardRoute,
});

function LeaderboardRoute() {
  useDocumentTitle('Leaderboard - EduAdapt');
  const [activeTab, setActiveTab] = React.useState<string>('global');
  const [selectedCourseId, setSelectedCourseId] = React.useState<string>('');
  const [viewingStudent, setViewingStudent] = React.useState<(LeaderboardEntryData & { rank: number }) | null>(null);

  const { user } = useAuth();
  const { data: globalData, isLoading: globalLoading } = useGlobalLeaderboard(50);
  const { data: coursesData } = useDepartmentCourses(user?.departmentId || '');
  const courses = React.useMemo(() => coursesData?.pages?.flatMap(p => p.items) || [], [coursesData]);

  const effectiveCourseId = selectedCourseId || (courses.length > 0 ? courses[0]._id : '');
  const { data: courseLeaderboardData, isLoading: courseLoading } = useCourseLeaderboard(effectiveCourseId, 50);

  const currentItems = activeTab === 'global' ? (globalData?.items || []) : (courseLeaderboardData?.items || []);
  const isLoading = activeTab === 'global' ? globalLoading : courseLoading;

  const topThree = currentItems.slice(0, 3);

  // Check if current user is in leaderboard
  const currentUserIndex = currentItems.findIndex((entry) => {
    if (!user) return false;
    const sId = entry.studentId?._id || (entry.studentId as any)?.id;
    return sId === (user as any)._id || sId === user.id || entry.studentId?.name === user.name;
  });

  const renderRankBadge = (rank: number) => {
    if (rank === 1) {
      return (
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-500/20 text-amber-500 font-bold border border-amber-500/30">
          <Crown size={15} />
        </span>
      );
    }
    if (rank === 2) {
      return (
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-300/20 text-slate-300 font-bold border border-slate-400/30">
          <Medal size={15} />
        </span>
      );
    }
    if (rank === 3) {
      return (
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-700/20 text-amber-600 font-bold border border-amber-700/30">
          <Medal size={15} />
        </span>
      );
    }
    return (
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-surface-raised text-text-muted font-mono font-semibold text-xs border border-border">
        {rank}
      </span>
    );
  };

  return (
    <AppLayout>
      <div className="w-full max-w-[1440px] mx-auto space-y-6">
        
        {/* PAGE HEADER */}
        <PageHeader
          eyebrow="ACADEMIC STANDINGS"
          title="Leaderboard"
          description="Track top performing students, mastery progression, and course rankings."
          actions={
            <div className="flex items-center gap-3">
              <SegmentedControl
                options={[
                  { value: 'global', label: 'Global Standings' },
                  { value: 'course', label: 'Course Standings' },
                ]}
                value={activeTab}
                onChange={setActiveTab}
                size="sm"
              />

              {activeTab === 'course' && courses.length > 0 && (
                <select
                  value={effectiveCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium border border-border bg-surface text-text-primary focus:outline-none focus:ring-2 focus:ring-primary"
                  aria-label="Filter leaderboard by course"
                >
                  {courses.map((c: Course) => (
                    <option key={c._id} value={c._id}>
                      {c.code} - {c.title}
                    </option>
                  ))}
                </select>
              )}
            </div>
          }
        />

        {/* TOP 3 PODIUM STRIP (2nd on left, 1st in center elevated, 3rd on right) */}
        {!isLoading && topThree.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end max-w-4xl mx-auto">
            
            {/* Rank 2 (Silver) */}
            {topThree[1] && (
              <Card className="text-center p-4 border-border bg-surface order-2 md:order-1">
                <div className="w-10 h-10 rounded-full bg-slate-300/15 text-slate-300 flex items-center justify-center mx-auto mb-2 border border-slate-400/20">
                  <Medal size={20} />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-surface-raised text-text-secondary border border-border inline-block mb-1">
                  2nd Place
                </span>
                <h3 className="text-sm font-bold text-text-primary truncate mb-0.5">
                  {topThree[1].studentId?.name || 'Anonymous Student'}
                </h3>
                <p className="text-xs text-text-muted mb-2 font-mono">Rank #2</p>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-raised border border-border">
                  <Zap size={13} className="text-primary" />
                  <span className="font-bold font-mono text-sm text-text-primary">{Math.round(topThree[1].score)}</span>
                  <span className="text-[11px] text-text-muted">pts</span>
                </div>
              </Card>
            )}

            {/* Rank 1 (Gold - Center and Elevated) */}
            {topThree[0] && (
              <Card className="text-center p-5 border-primary/40 bg-surface shadow-md order-1 md:order-2 relative">
                <div className="w-12 h-12 rounded-full bg-amber-500/20 text-amber-500 flex items-center justify-center mx-auto mb-2 border border-amber-500/30">
                  <Crown size={26} />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/30 inline-block mb-1">
                  Champion • 1st Place
                </span>
                <h3 className="text-base font-bold text-text-primary truncate mb-0.5">
                  {topThree[0].studentId?.name || 'Anonymous Student'}
                </h3>
                <p className="text-xs text-text-muted mb-3 font-mono">Rank #1 Leader</p>
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary-light border border-primary/30">
                  <Zap size={15} className="text-primary" />
                  <span className="font-bold font-mono text-base text-primary">{Math.round(topThree[0].score)}</span>
                  <span className="text-xs text-primary/80">pts</span>
                </div>
              </Card>
            )}

            {/* Rank 3 (Bronze) */}
            {topThree[2] && (
              <Card className="text-center p-4 border-border bg-surface order-3">
                <div className="w-10 h-10 rounded-full bg-amber-700/15 text-amber-600 flex items-center justify-center mx-auto mb-2 border border-amber-700/20">
                  <Medal size={20} />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-surface-raised text-text-secondary border border-border inline-block mb-1">
                  3rd Place
                </span>
                <h3 className="text-sm font-bold text-text-primary truncate mb-0.5">
                  {topThree[2].studentId?.name || 'Anonymous Student'}
                </h3>
                <p className="text-xs text-text-muted mb-2 font-mono">Rank #3</p>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-raised border border-border">
                  <Zap size={13} className="text-primary" />
                  <span className="font-bold font-mono text-sm text-text-primary">{Math.round(topThree[2].score)}</span>
                  <span className="text-[11px] text-text-muted">pts</span>
                </div>
              </Card>
            )}
          </div>
        )}

        {/* LOADING STATE */}
        {isLoading && (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-14 rounded-xl" />
            ))}
          </div>
        )}

        {/* EMPTY STATE */}
        {!isLoading && currentItems.length === 0 && (
          <Card className="text-center py-12 px-6 max-w-lg mx-auto flex flex-col items-center">
            <div className="w-14 h-14 rounded-full bg-primary-light text-primary flex items-center justify-center mb-4">
              <Trophy size={28} />
            </div>
            <h3 className="text-base font-bold text-text-primary mb-1">
              No Leaderboard Rankings Yet
            </h3>
            <p className="text-xs text-text-secondary max-w-sm mb-6 leading-relaxed">
              Complete adaptive practice sessions or mock exam drills to earn points and claim your spot on the leaderboard.
            </p>
            <Link
              to="/exam-prep"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary-hover transition-colors no-underline"
            >
              <span>Start Practicing</span>
              <ArrowRight size={14} />
            </Link>
          </Card>
        )}

        {/* RANKED TABLE */}
        {!isLoading && currentItems.length > 0 && (
          <Card className="p-0 overflow-hidden">
            {/* Table Header */}
            <div className="grid grid-cols-12 gap-4 px-4 sm:px-6 py-3 bg-surface-raised border-b border-border text-[11px] font-semibold text-text-muted uppercase tracking-wider">
              <div className="col-span-2 sm:col-span-1">Rank</div>
              <div className="col-span-6 sm:col-span-7">Student</div>
              <div className="col-span-4 sm:col-span-2 text-right">Mastery Score</div>
              <div className="hidden sm:block sm:col-span-2 text-right">Profile</div>
            </div>

            {/* Table Rows */}
            <div className="divide-y divide-border">
              {currentItems.map((entry, index) => {
                const rank = index + 1;
                const isUser = index === currentUserIndex;

                return (
                  <div
                    key={entry._id || index}
                    className={`grid grid-cols-12 gap-4 px-4 sm:px-6 py-3.5 items-center transition-colors ${
                      isUser
                        ? 'bg-primary-light/15 hover:bg-primary-light/25 font-semibold'
                        : 'hover:bg-surface-raised/50'
                    }`}
                  >
                    {/* Rank */}
                    <div className="col-span-2 sm:col-span-1 flex items-center">
                      {renderRankBadge(rank)}
                    </div>

                    {/* Student Name & Meta */}
                    <div className="col-span-6 sm:col-span-7 min-w-0 pr-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-text-primary truncate">
                          {entry.studentId?.name || 'Anonymous Student'}
                        </span>
                        {isUser && (
                          <span className="text-[10px] font-bold px-2 py-0.2 rounded-full bg-primary text-white">
                            You
                          </span>
                        )}
                      </div>
                      {entry.courseId && (
                        <p className="text-xs text-text-muted font-mono truncate mt-0.5">
                          {entry.courseId.code} • {entry.courseId.title}
                        </p>
                      )}
                    </div>

                    {/* Mastery Score */}
                    <div className="col-span-4 sm:col-span-2 text-right">
                      <span className="font-mono font-bold text-sm text-primary">
                        {Math.round(entry.score)}
                      </span>
                      <span className="text-[11px] text-text-muted ml-1">pts</span>
                    </div>

                    {/* Action */}
                    <div className="hidden sm:flex sm:col-span-2 justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setViewingStudent({ ...entry, rank })}
                        className="text-xs"
                      >
                        Details
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* VIEW STUDENT DETAILS MODAL */}
        <Modal
          isOpen={!!viewingStudent}
          onClose={() => setViewingStudent(null)}
          title="Competitor Standing"
          description="Detailed leaderboard metrics and standings"
          size="sm"
        >
          {viewingStudent && (
            <div className="space-y-4">
              <div className="text-center p-4 bg-surface-raised rounded-xl border border-border">
                <div className="w-12 h-12 rounded-full bg-primary-light text-primary flex items-center justify-center mx-auto mb-2">
                  <User size={24} />
                </div>
                <h3 className="text-base font-bold text-text-primary mb-1">
                  {viewingStudent.studentId?.name || 'Anonymous Student'}
                </h3>
                <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-full bg-surface border border-border text-text-secondary">
                  Rank #{viewingStudent.rank}
                </span>
              </div>

              <div className="space-y-2 text-xs divide-y divide-border/60">
                <div className="flex justify-between py-2">
                  <span className="text-text-secondary">Total Mastery Score</span>
                  <span className="font-mono font-bold text-primary">{Math.round(viewingStudent.score)} pts</span>
                </div>
                {viewingStudent.courseId && (
                  <div className="flex justify-between py-2">
                    <span className="text-text-secondary">Course Track</span>
                    <span className="font-mono font-semibold text-text-primary">{viewingStudent.courseId.code}</span>
                  </div>
                )}
                <div className="flex justify-between py-2">
                  <span className="text-text-secondary">Standing Status</span>
                  <span className="text-success font-semibold">Active Contender</span>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button variant="secondary" size="sm" onClick={() => setViewingStudent(null)}>
                  Close
                </Button>
              </div>
            </div>
          )}
        </Modal>

      </div>
    </AppLayout>
  );
}

export default LeaderboardRoute;
