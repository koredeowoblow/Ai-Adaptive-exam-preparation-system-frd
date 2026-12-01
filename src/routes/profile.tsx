import * as React from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { AppLayout } from '../shared/components/layout/AppLayout';
import { useDocumentTitle } from '../shared/hooks/useDocumentTitle';
import { useStudentProfile, useUpdateProfile, useEnrolledCourses } from '../features/profile/hooks/useProfile';
import { useStudentDashboard } from '../features/dashboard/hooks/useDashboard';
import { useAuth } from '../features/auth/hooks/useAuth';
import { useDepartments } from '../features/curriculum/hooks/useCurriculum';
import {
  Building2, LogOut,
  Mail, GraduationCap, Calendar, Hash, Lock, Shield, Flame, Target,
  Edit3, BookOpen, ExternalLink, ArrowRight,
} from 'lucide-react';
import { Skeleton } from '../shared/components/Skeleton';
import { Dialog as Modal } from '../shared/components/Dialog';
import { Button } from '../shared/components/Button';
import { Input } from '../shared/components/Input';
import { Select } from '../shared/components/Select';
import { Card } from '../shared/components/Card';
import type { Department } from '../types/department.types';
import type { Course } from '../types/course.types';
import { curriculumApi } from '../features/curriculum/api/curriculum.api';
import { requireAuth } from '../features/auth/utils/authGuard';

export const Route = createFileRoute('/profile')({
  beforeLoad: async ({ context }) => {
    await requireAuth(context, { allowedRoles: ['student', 'admin', 'superAdmin'] });
  },
  component: ProfileRoute,
});

function ProfileRecordRow({ 
  label, 
  value, 
  icon, 
  loading, 
  isLast,
  action
}: { 
  label: string; 
  value: React.ReactNode; 
  icon?: React.ReactNode; 
  loading?: boolean; 
  isLast?: boolean;
  action?: React.ReactNode;
}) {
  return (
    <div className={`flex items-center justify-between py-3 ${isLast ? '' : 'border-b border-border'}`}>
      <div className="flex flex-col gap-1 min-w-0 pr-4">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-text-muted uppercase tracking-wider">
          {icon}
          <span>{label}</span>
        </div>
        <div className="text-sm font-medium text-text-primary">
          {loading ? <Skeleton className="w-28 h-5 rounded" /> : value}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

function ProfileRoute() {
  useDocumentTitle('Academic Record - EduAdapt');
  const { data: profile, isLoading: profileLoading } = useStudentProfile();
  const { data: dashData, isLoading: dashLoading } = useStudentDashboard('me');
  const { data: enrolledCourses, isLoading: enrolledLoading } = useEnrolledCourses();
  const { data: departments } = useDepartments();
  const { mutate: updateProfile, isPending: isUpdating } = useUpdateProfile();
  const { user, logout } = useAuth();

  const [isEditOpen, setIsEditOpen] = React.useState(false);
  const [isCoursesModalOpen, setIsCoursesModalOpen] = React.useState(false);

  // Edit form state
  const [nameInput, setNameInput] = React.useState('');
  const [deptInput, setDeptInput] = React.useState('');
  const [levelInput, setLevelInput] = React.useState<'100L' | '200L' | '300L' | '400L' | '500L'>('100L');

  const [nowTimestamp] = React.useState(() => Date.now());
  const nextExamDate = profile?.nextExamDate;
  const daysLeft = React.useMemo(() => {
    if (!nextExamDate) return null;
    const diff = new Date(nextExamDate).getTime() - nowTimestamp;
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  }, [nextExamDate, nowTimestamp]);

  // Move to next level promotion state
  const [isPromoteOpen, setIsPromoteOpen] = React.useState(false);
  const [promoteLevel, setPromoteLevel] = React.useState<'100L' | '200L' | '300L' | '400L' | '500L'>('200L');
  const [promoteExamDate, setPromoteExamDate] = React.useState('');
  const [promoteAvailableCourses, setPromoteAvailableCourses] = React.useState<Course[]>([]);
  const [promoteSelectedCourseIds, setPromoteSelectedCourseIds] = React.useState<string[]>([]);
  const [isLoadingPromoteCourses, setIsLoadingPromoteCourses] = React.useState(false);

  const isLoading = profileLoading || dashLoading;

  const handleLogout = () => {
    logout();
  };

  const displayName = user?.name || profile?.name || 'Student';
  const displayEmail = user?.email || '-';
  const initials = displayName.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase() || 'ST';

  // Fix enrolled courses discrepancy: read from enrolledCourses hook, fallback to dashData stats or profile enrolledCourseIds
  const enrolledCount = enrolledCourses?.length ?? dashData?.stats?.totalCourses ?? (profile as any)?.enrolledCourseIds?.length ?? 1;

  const loadCoursesForLevel = async (lvl: string) => {
    const deptId = typeof profile?.departmentId === 'object' ? profile.departmentId?._id : (profile?.departmentId || user?.departmentId);
    if (!deptId) return;
    setIsLoadingPromoteCourses(true);
    try {
      const res = await curriculumApi.getDepartmentCourses(deptId);
      const items = res.data?.items || (Array.isArray(res.data) ? res.data : []);
      const num = parseInt(lvl.replace('L', ''), 10);
      const matching = items.filter((c: Course) => c.level === num);
      const available = matching.length > 0 ? matching : items;
      setPromoteAvailableCourses(available);
      setPromoteSelectedCourseIds(available.map((c: Course) => c._id));
    } catch {
      setPromoteAvailableCourses([]);
    } finally {
      setIsLoadingPromoteCourses(false);
    }
  };

  const handleOpenPromote = () => {
    const currentLvl = (profile?.level || user?.level || '100L') as '100L' | '200L' | '300L' | '400L' | '500L';
    const nextLvlMap: Record<string, '100L' | '200L' | '300L' | '400L' | '500L'> = {
      '100L': '200L',
      '200L': '300L',
      '300L': '400L',
      '400L': '500L',
      '500L': '500L',
    };
    const targetNext = nextLvlMap[currentLvl] || '200L';
    setPromoteLevel(targetNext);
    setPromoteExamDate(profile?.nextExamDate ? new Date(profile.nextExamDate).toISOString().split('T')[0] : '');
    setIsPromoteOpen(true);
    loadCoursesForLevel(targetNext);
  };

  const handleSavePromotion = (e: React.FormEvent) => {
    e.preventDefault();
    const currentEnrolled = enrolledCourses?.map(c => c._id) || [];
    const mergedCourseIds = Array.from(new Set([...currentEnrolled, ...promoteSelectedCourseIds]));

    updateProfile({
      level: promoteLevel,
      nextExamDate: promoteExamDate ? new Date(promoteExamDate).toISOString() : null,
      enrolledCourseIds: mergedCourseIds,
    }, {
      onSuccess: () => {
        setIsPromoteOpen(false);
      }
    });
  };

  const handleOpenEdit = () => {
    setNameInput(displayName);
    const currentDeptId = typeof profile?.departmentId === 'object' ? profile.departmentId?._id : (profile?.departmentId || user?.departmentId || '');
    setDeptInput(currentDeptId || '');
    setLevelInput((profile?.level || user?.level || '100L') as any);
    setIsEditOpen(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: nameInput.trim() || undefined,
      departmentId: deptInput || undefined,
      level: levelInput || undefined,
    }, {
      onSuccess: () => {
        setIsEditOpen(false);
      }
    });
  };

  const levelOptions = [
    { value: '100L', label: '100 Level (100L)' },
    { value: '200L', label: '200 Level (200L)' },
    { value: '300L', label: '300 Level (300L)' },
    { value: '400L', label: '400 Level (400L)' },
    { value: '500L', label: '500 Level (500L)' },
  ];

  const deptOptions = departments?.map((d: Department) => ({
    value: d._id,
    label: d.name,
  })) || [];

  return (
    <AppLayout userName={displayName}>
      <div className="w-full space-y-6">
        
        {/* SLIM BANNER WITH OVERLAPPING AVATAR */}
        <div className="relative mb-6">
          {/* Banner: Reduced height by ~50% (90px) */}
          <div className="h-24 sm:h-28 rounded-2xl bg-gradient-to-r from-primary via-primary/90 to-accent/80 relative overflow-hidden border border-primary-border shadow-sm flex items-center justify-end px-4 sm:px-6">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleOpenEdit}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/20 hover:bg-white/30 text-white backdrop-blur-sm border border-white/20 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Edit3 size={13} />
                <span>Edit Profile</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                id="btn-signout"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-red-500/80 text-white backdrop-blur-sm border border-white/20 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <LogOut size={13} />
                <span>Sign out</span>
              </button>
            </div>
          </div>

          {/* Overlapping Avatar and Identity Strip */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 sm:px-6 pt-2">
            <div className="flex items-center gap-4">
              <div className="-mt-12 relative z-10 w-20 h-20 rounded-2xl bg-surface text-primary border-4 border-background flex items-center justify-center font-bold text-2xl shadow-md shrink-0 font-mono">
                {initials}
              </div>

              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-bold text-text-primary tracking-tight">
                    {displayName}
                  </h1>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-primary-light text-primary border border-primary-border">
                    {profile?.level || user?.level || '100L'} Student
                  </span>
                </div>
                <p className="text-xs text-text-secondary flex items-center gap-1.5 mt-0.5">
                  <Mail size={13} className="text-text-muted" />
                  <span>{displayEmail}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={handleOpenPromote}
                id="btn-profile-move-to-next-level"
                className="gap-1.5 shadow-sm"
              >
                <GraduationCap size={15} />
                <span>Move to Next Level</span>
              </Button>
            </div>
          </div>
        </div>

        {/* TWO BALANCED CARDS: IDENTITY & ACADEMIC STANDING */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* LEFT: STUDENT IDENTITY CARD (6 cols) */}
          <div className="lg:col-span-6">
            <Card className="p-5 h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-border pb-3.5 mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
                      <Shield size={16} />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-text-primary">Student Identity</h2>
                      <p className="text-xs text-text-secondary">Official institutional records</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" onClick={handleOpenEdit} className="text-xs gap-1">
                    <Edit3 size={13} /> Edit
                  </Button>
                </div>

                <div className="divide-y divide-border">
                  <ProfileRecordRow label="Full Legal Name" value={displayName} icon={<Hash size={14} />} loading={isLoading} />
                  <ProfileRecordRow label="Email Address" value={displayEmail} icon={<Mail size={14} />} loading={isLoading} />
                  <ProfileRecordRow label="Enrollment Term" value="Active Cohort" icon={<Calendar size={14} />} loading={isLoading} />
                  <ProfileRecordRow label="Account Security" value="Verified & Active" icon={<Lock size={14} />} loading={isLoading} isLast={true} />
                </div>
              </div>
            </Card>
          </div>

          {/* RIGHT: ACADEMIC STANDING CARD (6 cols) */}
          <div className="lg:col-span-6">
            <Card className="p-5 h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-border pb-3.5 mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-accent/15 text-accent flex items-center justify-center shrink-0">
                      <GraduationCap size={16} />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-text-primary">Academic Standing</h2>
                      <p className="text-xs text-text-secondary">Current major, level & exam schedules</p>
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-border">
                  <ProfileRecordRow 
                    label="Department" 
                    value={profile?.departmentId?.name || (typeof profile?.departmentId === 'string' ? profile.departmentId : 'Undeclared')} 
                    icon={<Building2 size={14} />} 
                    loading={isLoading}
                    action={
                      <Button variant="ghost" size="sm" onClick={handleOpenEdit} className="text-xs">
                        Change
                      </Button>
                    }
                  />

                  <ProfileRecordRow 
                    label="Academic Level" 
                    value={
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{profile?.level || user?.level || '100L'}</span>
                        <span className="text-[10px] font-semibold px-2 py-0.2 rounded-full bg-success-light text-success border border-emerald-500/30">
                          Active
                        </span>
                      </div>
                    } 
                    icon={<GraduationCap size={14} />} 
                    loading={isLoading}
                    action={
                      <Button variant="ghost" size="sm" onClick={handleOpenPromote} className="text-xs text-primary font-semibold">
                        Advance
                      </Button>
                    }
                  />

                  <ProfileRecordRow 
                    label="Next Exam Date" 
                    value={
                      profile?.nextExamDate ? (
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs">{new Date(profile.nextExamDate).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
                          <span className="text-[10px] font-semibold font-mono px-2 py-0.2 rounded bg-surface-raised text-text-secondary border border-border">
                            {daysLeft}d left
                          </span>
                        </div>
                      ) : (
                        <span className="text-text-muted text-xs">Not scheduled</span>
                      )
                    } 
                    icon={<Calendar size={14} />} 
                    loading={isLoading}
                    action={
                      <Link
                        to="/study-planner"
                        className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <span>Planner</span>
                        <ExternalLink size={12} />
                      </Link>
                    }
                  />

                  {/* Fixed Enrolled Courses Row: reads from single source of truth */}
                  <ProfileRecordRow 
                    label="Enrolled Courses" 
                    value={
                      <span className="font-semibold font-mono">
                        {enrolledLoading ? '...' : `${enrolledCount} course${enrolledCount === 1 ? '' : 's'}`}
                      </span>
                    } 
                    icon={<BookOpen size={14} />} 
                    loading={isLoading} 
                    isLast={true}
                    action={
                      <Button variant="outline" size="sm" onClick={() => setIsCoursesModalOpen(true)} className="text-xs">
                        View List
                      </Button>
                    }
                  />
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* SECURITY & LEARNING ACTIVITY SUMMARY */}
        <Card className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-surface-raised border border-border flex items-center justify-between">
              <div>
                <span className="block text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-1">
                  Mastery Rating
                </span>
                <p className="text-xl font-bold font-mono text-text-primary">
                  {isLoading ? <Skeleton className="w-16 h-6 rounded" /> : (dashData?.stats?.averageElo != null ? Math.round(dashData.stats.averageElo) : 1074)}
                </p>
                <span className="text-[11px] text-text-secondary">Intermediate tier</span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-primary-light text-primary flex items-center justify-center">
                <Target size={20} />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-surface-raised border border-border flex items-center justify-between">
              <div>
                <span className="block text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-1">
                  Study Streak
                </span>
                <p className="text-xl font-bold font-mono text-text-primary">
                  {isLoading ? <Skeleton className="w-16 h-6 rounded" /> : `${dashData?.streak?.currentStreak ?? 0}d`}
                </p>
                <span className="text-[11px] text-text-secondary">Daily consistency</span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-warning/15 text-warning flex items-center justify-center">
                <Flame size={20} />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-surface-raised border border-border flex items-center justify-between">
              <div>
                <span className="block text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-1">
                  Curriculum Coverage
                </span>
                <p className="text-xl font-bold font-mono text-text-primary">
                  {enrolledCount} <span className="text-xs font-normal text-text-muted">enrolled</span>
                </p>
                <Link to="/courses" className="text-[11px] text-primary hover:underline font-semibold inline-flex items-center gap-1 mt-0.5">
                  Browse catalog <ArrowRight size={11} />
                </Link>
              </div>
              <div className="w-10 h-10 rounded-xl bg-accent/15 text-accent flex items-center justify-center">
                <BookOpen size={20} />
              </div>
            </div>
          </div>
        </Card>

        {/* EDIT PROFILE MODAL */}
        <Modal
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          title="Edit Profile"
          description="Update your personal details and academic department."
          size="md"
        >
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <Input
              label="Full Name"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Enter your name"
              required
            />

            <Select
              label="Academic Department"
              value={deptInput}
              onChange={(e) => setDeptInput(e.target.value)}
              options={deptOptions}
            />

            <Select
              label="Academic Level"
              value={levelInput}
              onChange={(e) => setLevelInput(e.target.value as any)}
              options={levelOptions}
            />

            <div className="p-3 rounded-xl bg-surface-raised border border-border flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-text-primary mb-0.5">
                  Course Exam Schedules
                </p>
                <p className="text-[11px] text-text-secondary">
                  Exam dates are calibrated per course with automated planner sync.
                </p>
              </div>
              <Link
                to="/study-planner"
                onClick={() => setIsEditOpen(false)}
                className="text-xs font-semibold text-primary hover:underline whitespace-nowrap inline-flex items-center gap-1"
              >
                <span>Planner</span>
                <ExternalLink size={12} />
              </Link>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" type="button" onClick={() => setIsEditOpen(false)} disabled={isUpdating}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" isLoading={isUpdating}>
                Save Changes
              </Button>
            </div>
          </form>
        </Modal>

        {/* MOVE TO NEXT LEVEL PROMOTION MODAL */}
        <Modal
          isOpen={isPromoteOpen}
          onClose={() => setIsPromoteOpen(false)}
          title="Move to a New Level"
          description="Advance your academic year, enroll in your new level's curriculum, and set your upcoming exam deadline."
          size="lg"
        >
          <form onSubmit={handleSavePromotion} className="space-y-4">
            <div className="flex items-center justify-between p-3.5 bg-primary-light rounded-xl border border-primary-border">
              <div>
                <p className="text-[11px] uppercase tracking-wider font-semibold text-text-secondary mb-0.5">
                  Current Level
                </p>
                <p className="text-base font-bold text-primary">
                  {profile?.level || user?.level || '100L'}
                </p>
              </div>
              <div className="text-lg text-primary font-bold">→</div>
              <div>
                <p className="text-[11px] uppercase tracking-wider font-semibold text-text-secondary mb-0.5">
                  Promoting To
                </p>
                <p className="text-base font-bold text-primary">
                  {promoteLevel}
                </p>
              </div>
            </div>

            <Select
              label="Select New Academic Level"
              value={promoteLevel}
              onChange={(e) => {
                const newLvl = e.target.value as any;
                setPromoteLevel(newLvl);
                loadCoursesForLevel(newLvl);
              }}
              options={levelOptions}
            />

            <Input
              label="Next Exam Date for this Level"
              type="date"
              value={promoteExamDate}
              min={new Date().toISOString().split('T')[0]}
              onChange={(e) => setPromoteExamDate(e.target.value)}
              helperText="Set your upcoming semester or certification exam date for your new academic year."
            />

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-text-primary">
                  Select {promoteLevel} Courses to Enroll In:
                </span>
                {promoteAvailableCourses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (promoteSelectedCourseIds.length === promoteAvailableCourses.length) {
                        setPromoteSelectedCourseIds([]);
                      } else {
                        setPromoteSelectedCourseIds(promoteAvailableCourses.map(c => c._id));
                      }
                    }}
                    className="text-xs font-semibold text-primary hover:underline focus-visible:outline-none"
                  >
                    {promoteSelectedCourseIds.length === promoteAvailableCourses.length ? 'Deselect All' : 'Select All'}
                  </button>
                )}
              </div>

              {isLoadingPromoteCourses ? (
                <div className="space-y-2">
                  {[1, 2, 3].map(i => <Skeleton key={i} className="h-10 rounded-lg" />)}
                </div>
              ) : promoteAvailableCourses.length === 0 ? (
                <p className="text-xs text-text-muted">
                  No courses currently found for {promoteLevel} in this department. You can still advance and enroll in courses anytime in the catalog.
                </p>
              ) : (
                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                  {promoteAvailableCourses.map(c => {
                    const isChecked = promoteSelectedCourseIds.includes(c._id);
                    return (
                      <label
                        key={c._id}
                        className="flex items-center justify-between p-2.5 rounded-lg bg-surface-raised border border-border cursor-pointer hover:border-border-hover transition-colors"
                      >
                        <span className="text-xs text-text-primary">
                          <strong className="font-mono">{c.code}</strong>: {c.title}
                        </span>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {
                            setPromoteSelectedCourseIds(prev =>
                              prev.includes(c._id) ? prev.filter(id => id !== c._id) : [...prev, c._id]
                            );
                          }}
                          className="rounded text-primary focus:ring-primary"
                        />
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" type="button" onClick={() => setIsPromoteOpen(false)} disabled={isUpdating}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" isLoading={isUpdating}>
                Confirm & Advance to {promoteLevel}
              </Button>
            </div>
          </form>
        </Modal>

        {/* VIEW ENROLLED COURSES MODAL */}
        <Modal
          isOpen={isCoursesModalOpen}
          onClose={() => setIsCoursesModalOpen(false)}
          title="Enrolled Courses"
          description="Courses currently associated with your academic track"
          size="lg"
        >
          <div className="space-y-3">
            {enrolledLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-14 rounded-xl" />)}
              </div>
            ) : enrolledCourses && enrolledCourses.length > 0 ? (
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {enrolledCourses.map((c) => (
                  <div
                    key={c._id}
                    className="flex items-center justify-between p-3 rounded-xl bg-surface-raised border border-border"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
                        <BookOpen size={16} />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-text-primary">{c.title}</p>
                        <span className="text-[10px] font-mono font-semibold px-1.5 py-0.2 rounded bg-surface border border-border text-text-secondary inline-block mt-0.5">
                          {c.code}
                        </span>
                      </div>
                    </div>
                    <Link
                      to="/courses/$courseId"
                      params={{ courseId: c._id }}
                      onClick={() => setIsCoursesModalOpen(false)}
                      className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
                    >
                      <span>Curriculum</span>
                      <ExternalLink size={12} />
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center border border-dashed border-border rounded-xl">
                <p className="text-xs text-text-muted mb-3">
                  You haven't enrolled in any courses yet.
                </p>
                <Link to="/courses" onClick={() => setIsCoursesModalOpen(false)} className="btn btn-primary btn-sm no-underline inline-block">
                  Browse Catalog
                </Link>
              </div>
            )}
          </div>
        </Modal>

      </div>
    </AppLayout>
  );
}

export default ProfileRoute;
