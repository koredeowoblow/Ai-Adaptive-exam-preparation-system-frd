import * as React from 'react';
import type { Course } from '../../../types/course.types';
import { Link } from '@tanstack/react-router';
import { ArrowRight, BookOpen, Check } from 'lucide-react';

export interface CourseCardProps {
  course: Course;
  index?: number;
  isEnrolled?: boolean;
}

export const CourseCard: React.FC<CourseCardProps> = ({ course, isEnrolled }) => {
  const topicCount = (course as any).topicCount ?? (course as any).topics?.length;

  return (
    <Link
      to="/courses/$courseId"
      params={{ courseId: course._id }}
      className="block h-full no-underline group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl"
    >
      <div className="h-full rounded-xl border border-border bg-surface p-4 flex flex-col justify-between shadow-1 hover:border-border-hover hover:shadow-2 hover:-translate-y-0.5 transition-all duration-150 relative">
        <div className="space-y-2">
          {/* Top metadata row: Code, Level pill, and optional Enrolled badge */}
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-surface-raised text-text-primary border border-border">
                {course.code}
              </span>
              {course.level && (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-primary-light text-primary border border-primary-border">
                  {course.level}L
                </span>
              )}
            </div>

            {isEnrolled && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-success-light text-success border border-emerald-500/30">
                <Check size={11} strokeWidth={2.5} /> Enrolled
              </span>
            )}
          </div>

          {/* Title (max 2 lines) */}
          <h3 className="text-sm font-semibold text-text-primary line-clamp-2 leading-snug group-hover:text-primary transition-colors m-0 pt-0.5">
            {course.title}
          </h3>

          {/* Optional description */}
          {course.description && (
            <p className="text-xs text-text-secondary line-clamp-2 leading-relaxed m-0">
              {course.description}
            </p>
          )}
        </div>

        {/* Footer: topic count or explore action */}
        <div className="pt-3 mt-3 border-t border-border flex items-center justify-between text-xs text-text-muted">
          <span className="flex items-center gap-1">
            <BookOpen size={12} className="text-text-muted" />
            <span>{topicCount !== undefined ? `${topicCount} topics` : 'Curriculum units'}</span>
          </span>

          <span className="inline-flex items-center gap-1 text-primary font-medium group-hover:translate-x-0.5 transition-transform">
            <span>Explore</span>
            <ArrowRight size={13} />
          </span>
        </div>
      </div>
    </Link>
  );
};
