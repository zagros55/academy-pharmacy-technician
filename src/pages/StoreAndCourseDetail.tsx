import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Lock,
  PlayCircle,
  Search,
  Send,
  ShoppingCart,
  X,
} from 'lucide-react';
import {
  apiFetch,
  downloadProtectedLesson,
  formatToman,
  getCategoryLabel,
} from '../lib/api.ts';
import type { CourseItem, LessonItem, PageRoute, UserProfile } from '../types/academy.ts';

interface StorePageProps {
  courses: CourseItem[];
  enrolledCourseIds: number[];
  onOpenCourse: (courseId: number) => void;
  onAddToCart: (course: CourseItem) => void;
  onNavigate: (page: PageRoute) => void;
}

export const StorePage: React.FC<StorePageProps> = ({
  courses,
  enrolledCourseIds,
  onOpenCourse,
  onAddToCart,
  onNavigate,
}) => {
  const [category, setCategory] = useState<string>('all');
  const [query, setQuery] = useState<string>('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((c) => {
      const catOk = category === 'all' || c.category === category;
      if (!catOk) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.instructor.toLowerCase().includes(q)
      );
    });
  }, [courses, category, query]);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      <div className="glass-surface rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
              فروشگاه بسته‌ها و دوره‌های آموزشی
            </h1>
            <p className="max-w-2xl text-sm text-slate-300">
              تمامی دوره‌ها دارای جلسه پیش‌نمایش رایگان، جزوات PDF اختصاصی و فعال‌سازی خودکار از طریق
              ربات تلگرام هستند.
            </p>
          </div>
          <div className="relative w-full lg:w-80">
            <Search className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجوی نام دوره یا مدرس..."
              className="glass-input w-full rounded-xl py-2.5 pr-10 pl-4 text-sm"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {[
            { id: 'all', label: 'همه بسته‌ها' },
            { id: 'pharmacology', label: 'داروشناسی' },
            { id: 'prescription', label: 'نسخه‌خوانی' },
            { id: 'technician', label: 'مهارت‌های تکنسین' },
            { id: 'bundle', label: 'OTC و مکمل‌ها' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap ${
                category === tab.id ? 'glass-btn-primary' : 'glass-btn-secondary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((course) => {
          const isOwned = enrolledCourseIds.includes(course.id);
          return (
            <article
              key={course.id}
              className="glass-card flex flex-col overflow-hidden rounded-2xl"
            >
              <button
                type="button"
                onClick={() => onOpenCourse(course.id)}
                className="aspect-[4/3] w-full overflow-hidden text-right"
              >
                <img
                  src={course.coverImage}
                  alt={course.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition duration-300 hover:scale-105"
                />
              </button>

              <div className="flex flex-1 flex-col justify-between space-y-4 p-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-cyan-300">
                    <span>{getCategoryLabel(course.category)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-300">{course.durationLabel}</span>
                  </div>
                  <h2 className="text-lg font-bold text-white">
                    <button
                      type="button"
                      onClick={() => onOpenCourse(course.id)}
                      className="text-right transition-colors hover:text-cyan-300"
                    >
                      {course.title}
                    </button>
                  </h2>
                  <p className="text-xs leading-relaxed text-slate-300">{course.subtitle}</p>
                  <div className="text-xs text-slate-400">مدرس: {course.instructor}</div>
                </div>

                <div className="space-y-3 border-t border-white/10 pt-4">
                  <div className="flex items-baseline justify-between tabular-nums">
                    <div>
                      <div className="text-base font-extrabold text-white">
                        {formatToman(course.finalPriceToman)}
                      </div>
                      {course.discountPercent > 0 && (
                        <div className="text-xs text-slate-400 line-through">
                          {formatToman(course.priceToman)} ({course.discountPercent}% تخفیف)
                        </div>
                      )}
                    </div>
                    <div className="text-xs font-semibold text-cyan-300">
                      {course.priceStars} XTR
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenCourse(course.id)}
                      className="glass-btn-secondary flex-1 rounded-xl px-4 py-2.5 text-xs font-semibold whitespace-nowrap"
                    >
                      سرفصل و پیش‌نمایش
                    </button>
                    {isOwned ? (
                      <button
                        type="button"
                        onClick={() => onNavigate('student')}
                        className="glass-btn-primary flex-1 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap"
                      >
                        فعال در پنل
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onAddToCart(course)}
                        className="glass-btn-primary flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap"
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        <span>افزودن به سبد</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

interface CourseDetailPageProps {
  courseId: number;
  user: UserProfile | null;
  botUsername: string;
  onBackToStore: () => void;
  onAddToCart: (course: CourseItem) => void;
  onRequireAuth: () => void;
  onNavigateStudent: () => void;
}

export const CourseDetailPage: React.FC<CourseDetailPageProps> = ({
  courseId,
  user,
  botUsername,
  onBackToStore,
  onAddToCart,
  onRequireAuth,
  onNavigateStudent,
}) => {
  const [course, setCourse] = useState<CourseItem | null>(null);
  const [lessons, setLessons] = useState<LessonItem[]>([]);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [previewLesson, setPreviewLesson] = useState<LessonItem | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiFetch<{ course: CourseItem; lessons: LessonItem[]; isEnrolled: boolean }>(
      `/api/courses/${courseId}`,
    )
      .then((res) => {
        if (!active) return;
        setCourse(res.course);
        setLessons(res.lessons);
        setIsEnrolled(res.isEnrolled);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'خطا در بارگذاری دوره');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [courseId, user?.id]);

  const handleDirectBotPurchase = async () => {
    if (!course) return;
    if (!user) {
      onRequireAuth();
      return;
    }
    try {
      const res = await apiFetch<{ telegramDeepLink: string; order: { orderCode: string } }>(
        '/api/orders',
        {
          method: 'POST',
          body: JSON.stringify({ courseIds: [course.id] }),
        },
        true,
      );
      setActionMessage(
        `سفارش ${res.order.orderCode} ثبت شد. برای پرداخت و فعال‌سازی روی دکمه باز شدن ربات تلگرام کلیک کنید.`,
      );
      window.open(res.telegramDeepLink, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'خطا در ثبت سفارش');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="glass-surface h-80 animate-pulse rounded-3xl" />
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="glass-surface space-y-4 rounded-3xl p-8 text-center">
          <p className="text-rose-200">{error || 'دوره یافت نشد'}</p>
          <button
            type="button"
            onClick={onBackToStore}
            className="glass-btn-secondary rounded-xl px-5 py-2.5 text-sm font-semibold"
          >
            بازگشت به فروشگاه
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      <button
        type="button"
        onClick={onBackToStore}
        className="glass-btn-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
      >
        <ArrowRight className="h-3.5 w-3.5" />
        <span>بازگشت به فروشگاه دوره‌ها</span>
      </button>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Main Course Content */}
        <div className="space-y-8 lg:col-span-8">
          <div className="glass-surface-strong overflow-hidden rounded-3xl">
            <img
              src={course.coverImage}
              alt={course.title}
              referrerPolicy="no-referrer"
              className="aspect-[16/9] w-full object-cover"
            />
            <div className="space-y-4 p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 text-xs text-cyan-300">
                <span>{getCategoryLabel(course.category)}</span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-300">{course.durationLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-300">{course.instructor}</span>
              </div>
              <h1 className="text-2xl font-extrabold text-white sm:text-3xl">{course.title}</h1>
              <p className="text-sm leading-relaxed text-slate-200">{course.description}</p>
            </div>
          </div>

          {/* Syllabus */}
          <div className="glass-surface space-y-4 rounded-3xl p-6 sm:p-8">
            <h2 className="text-xl font-bold text-white">سرفصل‌های جامع دوره</h2>
            <ul className="space-y-2.5">
              {course.syllabus.map((chapter, i) => (
                <li
                  key={chapter}
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-200"
                >
                  <span className="font-mono text-xs font-bold text-cyan-300 tabular-nums">
                    0{i + 1}
                  </span>
                  <span>{chapter}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Lessons & Free Preview */}
          <div className="glass-surface space-y-4 rounded-3xl p-6 sm:p-8">
            <h2 className="text-xl font-bold text-white">جلسات ویدئویی و جزوات PDF</h2>
            <div className="space-y-3">
              {lessons.map((lesson) => {
                const canAccess = lesson.isFreePreview || isEnrolled;
                return (
                  <div
                    key={lesson.id}
                    className="glass-card flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm font-bold text-white">
                        {canAccess ? (
                          <PlayCircle className="h-4 w-4 shrink-0 text-cyan-300" />
                        ) : (
                          <Lock className="h-4 w-4 shrink-0 text-slate-400" />
                        )}
                        <span>{lesson.title}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span>{lesson.lessonType === 'pdf' ? 'جزوه PDF' : 'جلسه ویدئویی'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{lesson.durationMinutes} دقیقه</span>
                        {lesson.isFreePreview && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-cyan-300">پیش‌نمایش رایگان</span>
                          </>
                        )}
                      </div>
                    </div>

                    {canAccess ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewLesson(lesson)}
                          className="glass-btn-secondary rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap"
                        >
                          مشاهده درس
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadProtectedLesson(
                              lesson.id,
                              lesson.fileName || `lesson-${lesson.id}.pdf`,
                            )
                          }
                          className="glass-btn-primary flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>دانلود جزوه</span>
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">پس از خرید فعال می‌شود</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Contiguous Purchase Module */}
        <div className="lg:col-span-4">
          <div className="glass-surface-strong sticky top-24 space-y-5 rounded-3xl p-6">
            <div className="space-y-1 border-b border-white/10 pb-4">
              <div className="text-xs text-slate-400">سرمایه‌گذاری آموزشی</div>
              <div className="text-2xl font-extrabold text-white tabular-nums">
                {formatToman(course.finalPriceToman)}
              </div>
              {course.discountPercent > 0 && (
                <div className="text-xs text-slate-400 line-through tabular-nums">
                  {formatToman(course.priceToman)} ({course.discountPercent}% تخفیف)
                </div>
              )}
              <div className="text-sm font-semibold text-cyan-300 tabular-nums">
                پرداخت تلگرامی: {course.priceStars} Telegram Stars (XTR)
              </div>
            </div>

            {actionMessage && (
              <div className="rounded-xl border border-cyan-400/35 bg-cyan-500/10 p-3 text-xs leading-relaxed text-cyan-100">
                {actionMessage}
              </div>
            )}

            {isEnrolled ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 p-3 text-xs text-emerald-100">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                  <span>دسترسی این دوره برای حساب شما فعال است.</span>
                </div>
                <button
                  type="button"
                  onClick={onNavigateStudent}
                  className="glass-btn-primary w-full rounded-xl px-4 py-3 text-sm font-bold"
                >
                  ورود به پنل دانشجو
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleDirectBotPurchase}
                  className="glass-btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold"
                >
                  <Send className="h-4 w-4" />
                  <span>خرید فوری با ربات @{botUsername}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAddToCart(course)}
                  className="glass-btn-secondary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold"
                >
                  <ShoppingCart className="h-4 w-4" />
                  <span>افزودن به سبد خرید</span>
                </button>
              </div>
            )}

            <div className="space-y-2 border-t border-white/10 pt-4 text-xs text-slate-300">
              <div>• جلوگیری خودکار از خرید و پرداخت تکراری</div>
              <div>• فعال‌سازی آنی پس از تأیید سرور تلگرام</div>
              <div>• دسترسی همیشگی به فایل‌ها و آزمون پایان دوره</div>
            </div>
          </div>
        </div>
      </div>

      {/* Free Preview / Lesson Viewer Modal */}
      {previewLesson && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md">
          <div className="glass-surface-strong w-full max-w-2xl space-y-5 rounded-3xl p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="text-xs font-semibold text-cyan-300">
                  {previewLesson.isFreePreview ? 'پیش‌نمایش رایگان دوره' : 'محتوای آموزشی دانشجو'}
                </div>
                <h3 className="mt-1 text-lg font-bold text-white">{previewLesson.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewLesson(null)}
                className="glass-btn-secondary flex h-9 w-9 items-center justify-center rounded-xl"
                aria-label="بستن پیش‌نمایش"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl border border-white/15 bg-slate-950/70 p-6 text-sm leading-relaxed text-slate-200">
              <p>{previewLesson.summary}</p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                <span className="text-xs text-slate-400">
                  مدت زمان: {previewLesson.durationMinutes} دقیقه
                </span>
                <button
                  type="button"
                  onClick={() =>
                    downloadProtectedLesson(
                      previewLesson.id,
                      previewLesson.fileName || `lesson-${previewLesson.id}.pdf`,
                    )
                  }
                  className="glass-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>دانلود نسخه PDF این جلسه</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
