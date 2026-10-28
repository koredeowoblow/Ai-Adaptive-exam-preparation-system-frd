import * as React from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { AppLayout } from '../../shared/components/layout/AppLayout';
import { useDepartments, useDepartmentCourses } from '../../features/curriculum/hooks/useCurriculum';
import { useEnrolledCourses } from '../../features/profile/hooks/useProfile';
import { CourseCard } from '../../features/curriculum/components/CourseCard';
import { Skeleton } from '../../shared/components/Skeleton';
import { ErrorState } from '../../shared/components/ErrorState';
import { EmptyState } from '../../shared/components/EmptyState';
import { PageHeader } from '../../shared/components/PageHeader';
import { Card } from '../../shared/components/Card';
import { Button } from '../../shared/components/Button';
import type { Department } from '../../types/department.types';
import type { Course } from '../../types/course.types';
import { Search, X, BookOpen } from 'lucide-react';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { useDocumentTitle } from '../../shared/hooks/useDocumentTitle';
import { requireAuth } from '../../features/auth/utils/authGuard';

export const Route = createFileRoute('/courses/')({
  beforeLoad: async ({ context }) => {
    await requireAuth(context, { allowedRoles: ['student', 'admin', 'superAdmin'] });
  },
  component: CoursesIndex,
});

function CoursesIndex() {
  useDocumentTitle('Courses - EduAdapt');
  const { user } = useAuth();
  const { data: departments, isLoading: deptsLoading, error: deptsError } = useDepartments();
  const { data: enrolledCourses } = useEnrolledCourses();
  const [selectedDeptId, setSelectedDeptId] = React.useState<string | null>(null);
  const [selectedLevel, setSelectedLevel] = React.useState<number | 'ALL'>('ALL');
  const [search, setSearch] = React.useState('');

  const isAdmin = user?.role === 'admin' || user?.role === 'superAdmin' || (user as any)?.type === 'admin';
  const userDeptId = (typeof user?.departmentId === 'object' && user?.departmentId !== null)
    ? (user.departmentId as any)._id
    : user?.departmentId;

  const visibleDepartments = React.useMemo(() => {
    if (!departments || !Array.isArray(departments)) return [];
    if (isAdmin) return departments;
    if (userDeptId) {
      const match = departments.filter((d: any) => d._id === userDeptId);
      if (match.length > 0) return match;
    }
    return departments;
  }, [departments, isAdmin, userDeptId]);

  const currentDeptName = React.useMemo(() => {
    if (!departments || !Array.isArray(departments)) return '';
    const d = departments.find((dept: any) => dept._id === (selectedDeptId || userDeptId));
    return d?.name || '';
  }, [departments, selectedDeptId, userDeptId]);

  React.useEffect(() => {
    if (userDeptId && !isAdmin) {
      setSelectedDeptId(userDeptId);
    } else if (visibleDepartments.length > 0 && !selectedDeptId) {
      setSelectedDeptId(visibleDepartments[0]._id);
    }
  }, [visibleDepartments, selectedDeptId, userDeptId, isAdmin]);

  const {
    data: coursesData,
    isLoading: coursesLoading,
    error: coursesError,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage
  } = useDepartmentCourses(selectedDeptId || '');

  const studentLevel = user?.level ?? '';
  const studentLevelNum = parseInt(studentLevel.replace(/\D/g, ''), 10) || 100;

  const allCourses = React.useMemo(() => {
    return coursesData?.pages.flatMap((page: any) => (Array.isArray(page) ? page : page?.items || [])) || [];
  }, [coursesData]);

  const enrolledIds = React.useMemo(() => {
    const ids = new Set<string>();
    enrolledCourses?.forEach((c: any) => ids.add(c._id));
    if (Array.isArray((user as any)?.enrolledCourseIds)) {
      (user as any).enrolledCourseIds.forEach((id: string) => ids.add(id));
    }
    return ids;
  }, [enrolledCourses, user]);

  const has500Courses = React.useMemo(() => {
    return allCourses.some((c: Course) => c.level === 500);
  }, [allCourses]);

  const filteredCourses = React.useMemo(() => {
    let result = [...allCourses];
    if (selectedLevel !== 'ALL') {
      result = result.filter((c: Course) => c.level === selectedLevel);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((c: Course) =>
        c.title.toLowerCase().includes(q) || c.code?.toLowerCase().includes(q)
      );
    }
    if (selectedLevel === 'ALL') {
      result.sort((a: Course, b: Course) => {
        const aIsOwn = a.level === studentLevelNum ? 1 : 0;
        const bIsOwn = b.level === studentLevelNum ? 1 : 0;
        if (aIsOwn !== bIsOwn) return bIsOwn - aIsOwn;
        if (a.level !== b.level) return (a.level || 0) - (b.level || 0);
        return (a.code || '').localeCompare(b.code || '');
      });
    }
    return result;
  }, [allCourses, search, selectedLevel, studentLevelNum]);

  if (deptsLoading || coursesLoading) {
    return (
      <AppLayout userName={user?.name || "Student"}>
        <div className="w-full max-w-[1440px] mx-auto space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-4 w-24 rounded" />
            <Skeleton className="h-8 w-48 rounded" />
            <Skeleton className="h-4 w-80 rounded" />
          </div>
          <Skeleton className="h-12 w-full rounded-xl" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <Skeleton key={i} className="h-48 rounded-xl" />
            ))}
          </div>
        </div>
      </AppLayout>
    );
  }

  if (deptsError || coursesError) {
    return (
      <AppLayout userName={user?.name || "Student"}>
        <div className="w-full max-w-[1440px] mx-auto py-12">
          <ErrorState message="We couldn't load the course catalog. Please check your connection and try again." />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout userName={user?.name || "Student"}>
      <div className="w-full max-w-[1440px] mx-auto space-y-6">

        {/* ── Page Header ── */}
        <PageHeader
          eyebrow="Academic Curriculum"
          title="Course Catalog"
          description={
            isAdmin
              ? 'Explore authentic LASUSTECH department courses organized by curriculum year.'
              : `Curriculum courses for ${currentDeptName ? `the Department of ${currentDeptName}` : 'your department'}.`
          }
          actions={
            <div className="text-xs text-text-muted font-medium bg-surface-raised border border-border px-3 py-1.5 rounded-lg tabular-nums">
              {filteredCourses.length} of {allCourses.length} {allCourses.length === 1 ? 'course' : 'courses'}
            </div>
          }
        />

        {/* ── Multi-Department Switcher (if admin or multiple) ── */}
        {visibleDepartments.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1 -mt-2">
            {visibleDepartments.map((dept: Department) => {
              const isActive = selectedDeptId === dept._id;
              const isUserDept = userDeptId === dept._id;
              return (
                <button
                  key={dept._id}
                  onClick={() => { setSelectedDeptId(dept._id); setSearch(''); }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
                    isActive
                      ? 'bg-primary text-white border-primary shadow-xs'
                      : 'bg-surface text-text-secondary border-border hover:bg-surface-raised hover:text-text-primary'
                  }`}
                >
                  <span>{dept.name}</span>
                  {isUserDept && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20 text-white font-bold">
                      My Dept
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* ── Toolbar Row: Search Left, Level Filter Chips Right (One Line) ── */}
        <Card compact className="p-3 sm:p-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Search Input (Left) */}
            <div className="relative flex-1 max-w-sm">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
              <input
                type="text"
                placeholder="Search by code or title..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-8 pl-9 pr-8 text-xs bg-surface-raised border border-border rounded-lg text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-text-muted hover:text-text-primary cursor-pointer border-none bg-transparent"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Level Filter Chips (Right) */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0">
              {(['ALL', 100, 200, 300, 400, 500] as const).map((lvl) => {
                const isSelected = selectedLevel === lvl;
                const isDisabled = lvl === 500 && !has500Courses;
                const label = lvl === 'ALL' ? 'All Levels' : `${lvl}L`;

                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => !isDisabled && setSelectedLevel(lvl)}
                    disabled={isDisabled}
                    aria-pressed={isSelected}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-all whitespace-nowrap select-none ${
                      isSelected
                        ? 'bg-primary text-white border-primary shadow-xs'
                        : 'bg-surface-raised text-text-secondary border-border hover:text-text-primary hover:bg-surface'
                    } ${isDisabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        {/* ── Courses Grid (3 or 4 per row, consistent height) ── */}
        {filteredCourses.length === 0 ? (
          <Card className="py-12 text-center">
            <EmptyState
              icon={<BookOpen size={28} className="text-text-muted" />}
              title="No courses match your filter"
              description={
                search
                  ? `No course matches "${search}". Try adjusting your keywords or selecting All Levels.`
                  : `There are currently no active course records under Level ${selectedLevel}.`
              }
              actionLabel="Reset filters"
              onAction={() => {
                setSearch('');
                setSelectedLevel('ALL');
              }}
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-stretch">
            {filteredCourses.map((course: Course) => (
              <CourseCard
                key={course._id}
                course={course}
                isEnrolled={enrolledIds.has(course._id)}
              />
            ))}
          </div>
        )}

        {/* Pagination Load More */}
        {hasNextPage && (
          <div className="flex justify-center pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              isLoading={isFetchingNextPage}
            >
              Load More Courses
            </Button>
          </div>
        )}

      </div>
    </AppLayout>
  );
}
