import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  LifeBuoy,
  RefreshCw,
  ShoppingBag,
  User,
  XCircle,
} from 'lucide-react';
import { apiFetch, downloadProtectedLesson, formatToman } from '../lib/api.ts';
import type {
  CertificateRecord,
  CourseItem,
  ExamAttemptRecord,
  ExamSummary,
  LessonItem,
  OrderRecord,
  SupportMessageRecord,
  UserProfile,
} from '../types/academy.ts';

interface StudentDashboardResponse {
  enrolledCourses: Array<CourseItem & { activatedAt: string; lessons: LessonItem[] }>;
  orders: OrderRecord[];
  exams: ExamSummary[];
  attempts: ExamAttemptRecord[];
  certificates: CertificateRecord[];
  supportMessages: SupportMessageRecord[];
}

interface ActiveExamSession {
  exam: ExamSummary;
  questions: Array<{ id: number; questionText: string; options: string[] }>;
  answers: Record<string, number>;
  secondsLeft: number;
}

interface ExamResultView {
  scorePercent: number;
  passed: boolean;
  correctCount: number;
  totalQuestions: number;
  passingScore: number;
  certificate: CertificateRecord | null;
  review: Array<{
    questionId: number;
    questionText: string;
    options: string[];
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string;
  }>;
}

interface StudentPanelProps {
  user: UserProfile;
  onUserUpdated: (u: UserProfile) => void;
  onGoToStore: () => void;
}

type StudentTab = 'courses' | 'exams' | 'orders' | 'certificates' | 'profile' | 'support';

export const StudentPanel: React.FC<StudentPanelProps> = ({
  user,
  onUserUpdated,
  onGoToStore,
}) => {
  const [tab, setTab] = useState<StudentTab>('courses');
  const [dashboard, setDashboard] = useState<StudentDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Profile form state
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone || '');
  const [telegramUsername, setTelegramUsername] = useState(user.telegramUsername || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Support form state
  const [supSubject, setSupSubject] = useState('');
  const [supMessage, setSupMessage] = useState('');

  // Exam runner state
  const [activeExam, setActiveExam] = useState<ActiveExamSession | null>(null);
  const [examResult, setExamResult] = useState<ExamResultView | null>(null);
  const [submittingExam, setSubmittingExam] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<StudentDashboardResponse>('/api/student/dashboard', {}, true);
      setDashboard(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در دریافت اطلاعات پنل');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleSubmitExam = useCallback(async () => {
    if (!activeExam || submittingExam) return;
    setSubmittingExam(true);
    try {
      const res = await apiFetch<ExamResultView>(
        `/api/exams/${activeExam.exam.id}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({ answers: activeExam.answers }),
        },
        true,
      );
      setExamResult(res);
      setActiveExam(null);
      await loadDashboard();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'خطا در ثبت آزمون');
    } finally {
      setSubmittingExam(false);
    }
  }, [activeExam, submittingExam, loadDashboard]);

  // Countdown timer for active exam
  useEffect(() => {
    if (!activeExam) return;
    if (activeExam.secondsLeft <= 0) {
      void handleSubmitExam();
      return;
    }
    const timer = setInterval(() => {
      setActiveExam((prev) =>
        prev ? { ...prev, secondsLeft: Math.max(0, prev.secondsLeft - 1) } : null,
      );
    }, 1000);
    return () => clearInterval(timer);
  }, [activeExam, handleSubmitExam]);

  const startExam = async (examId: number) => {
    setNotice(null);
    setExamResult(null);
    try {
      const data = await apiFetch<{
        exam: ExamSummary;
        questions: Array<{ id: number; questionText: string; options: string[] }>;
      }>(`/api/exams/${examId}/start`, {}, true);
      setActiveExam({
        exam: data.exam,
        questions: data.questions,
        answers: {},
        secondsLeft: data.exam.durationMinutes * 60,
      });
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'امکان شروع آزمون وجود ندارد');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setNotice(null);
    try {
      const res = await apiFetch<{ user: UserProfile }>(
        '/api/auth/profile',
        {
          method: 'PUT',
          body: JSON.stringify({ fullName, phone, telegramUsername }),
        },
        true,
      );
      onUserUpdated(res.user);
      setNotice('اطلاعات پروفایل با موفقیت ذخیره شد.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'خطا در ذخیره پروفایل');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCheckOrder = async (orderCode: string) => {
    setNotice(null);
    try {
      const res = await apiFetch<{ order: OrderRecord }>(
        `/api/orders/${encodeURIComponent(orderCode)}/status`,
        {},
        true,
      );
      if (res.order.status === 'paid') {
        setNotice(`سفارش ${orderCode} پرداخت و فعال شده است.`);
      } else {
        setNotice(`سفارش ${orderCode} هنوز در انتظار پرداخت در ربات تلگرام است.`);
      }
      await loadDashboard();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'خطا در بررسی سفارش');
    }
  };

  const handleSendSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    try {
      await apiFetch(
        '/api/support',
        {
          method: 'POST',
          body: JSON.stringify({
            senderName: user.fullName,
            senderEmail: user.email,
            subject: supSubject,
            message: supMessage,
          }),
        },
        true,
      );
      setSupSubject('');
      setSupMessage('');
      setNotice('تیکت پشتیبانی شما ثبت شد.');
      await loadDashboard();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'ارسال تیکت ناموفق بود');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="glass-surface-strong flex flex-col justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center">
        <div>
          <div className="text-xs font-semibold text-cyan-300">پنل اختصاصی دانشجو</div>
          <h1 className="mt-1 text-2xl font-extrabold text-white">خوش آمدید، {user.fullName}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <span dir="ltr">{user.email}</span>
            {user.telegramUsername && (
              <>
                <span aria-hidden="true">·</span>
                <span dir="ltr" className="font-mono text-cyan-300">
                  @{user.telegramUsername}
                </span>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          className="glass-btn-secondary flex items-center gap-2 self-start rounded-xl px-4 py-2.5 text-xs font-semibold sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>بروزرسانی پنل</span>
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'courses', label: 'بسته‌های من و کلاس درس', icon: BookOpen },
          { id: 'exams', label: 'آزمون آنلاین و نمرات', icon: FileCheck2 },
          { id: 'orders', label: 'سوابق خرید', icon: ShoppingBag },
          { id: 'certificates', label: 'گواهی‌های آموزشی', icon: Award },
          { id: 'profile', label: 'اطلاعات شخصی', icon: User },
          { id: 'support', label: 'ارتباط با پشتیبانی', icon: LifeBuoy },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as StudentTab)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold whitespace-nowrap ${
                tab === item.id ? 'glass-btn-primary' : 'glass-btn-secondary'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="glass-surface rounded-2xl border-cyan-400/40 bg-cyan-500/10 p-4 text-sm text-cyan-100">
          {notice}
        </div>
      )}

      {error && (
        <div className="glass-surface rounded-2xl border-rose-400/40 bg-rose-500/15 p-4 text-sm text-rose-100">
          {error}
        </div>
      )}

      {loading && !dashboard ? (
        <div className="glass-surface h-64 animate-pulse rounded-3xl" />
      ) : (
        dashboard && (
          <>
            {/* 1. Enrolled Courses */}
            {tab === 'courses' && (
              <div className="space-y-6">
                {dashboard.enrolledCourses.length === 0 ? (
                  <div className="glass-surface space-y-4 rounded-3xl p-10 text-center">
                    <BookOpen className="mx-auto h-10 w-10 text-cyan-300" />
                    <h2 className="text-lg font-bold text-white">هنوز بسته فعالی ندارید</h2>
                    <p className="text-sm text-slate-300">
                      پس از انتخاب دوره در فروشگاه و تکمیل پرداخت از طریق ربات تلگرام، دسترسی دوره
                      اینجا نمایش داده می‌شود.
                    </p>
                    <button
                      type="button"
                      onClick={onGoToStore}
                      className="glass-btn-primary rounded-xl px-5 py-2.5 text-sm font-bold"
                    >
                      مشاهده فروشگاه دوره‌ها
                    </button>
                  </div>
                ) : (
                  dashboard.enrolledCourses.map((course) => (
                    <div key={course.id} className="glass-surface space-y-5 rounded-3xl p-6">
                      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
                        <div>
                          <div className="text-xs text-cyan-300">دسترسی فعال · {course.instructor}</div>
                          <h2 className="mt-1 text-xl font-bold text-white">{course.title}</h2>
                        </div>
                        <span className="text-xs text-slate-300 tabular-nums">
                          تاریخ فعال‌سازی:{' '}
                          {new Date(course.activatedAt).toLocaleDateString('fa-IR')}
                        </span>
                      </div>

                      <div className="space-y-3">
                        {course.lessons.map((lesson) => (
                          <div
                            key={lesson.id}
                            className="glass-card flex flex-col justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center"
                          >
                            <div>
                              <div className="text-sm font-bold text-white">{lesson.title}</div>
                              <div className="mt-1 text-xs text-slate-300">{lesson.summary}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                downloadProtectedLesson(
                                  lesson.id,
                                  lesson.fileName || `lesson-${lesson.id}.pdf`,
                                )
                              }
                              className="glass-btn-primary flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap"
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>دریافت جزوه و محتوا</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* 2. Online Exams & Scores */}
            {tab === 'exams' && (
              <div className="space-y-6">
                {activeExam ? (
                  <div className="glass-surface-strong space-y-6 rounded-3xl p-6 sm:p-8">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                      <div>
                        <h2 className="text-xl font-bold text-white">{activeExam.exam.title}</h2>
                        <div className="mt-1 text-xs text-slate-300">
                          حدنصاب قبولی: {activeExam.exam.passingScore}%
                        </div>
                      </div>
                      <div className="flex items-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-4 py-2 font-mono text-sm font-bold text-cyan-300 tabular-nums">
                        <Clock className="h-4 w-4" />
                        <span>
                          {String(Math.floor(activeExam.secondsLeft / 60)).padStart(2, '0')}:
                          {String(activeExam.secondsLeft % 60).padStart(2, '0')}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-6">
                      {activeExam.questions.map((q, qIdx) => (
                        <div key={q.id} className="glass-card space-y-3 rounded-2xl p-5">
                          <div className="text-sm font-bold text-white">
                            {(qIdx + 1).toLocaleString('fa-IR')}. {q.questionText}
                          </div>
                          <div className="grid gap-2.5 sm:grid-cols-2">
                            {q.options.map((opt, optIdx) => {
                              const selected = activeExam.answers[String(q.id)] === optIdx;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() =>
                                    setActiveExam((prev) =>
                                      prev
                                        ? {
                                            ...prev,
                                            answers: {
                                              ...prev.answers,
                                              [String(q.id)]: optIdx,
                                            },
                                          }
                                        : null,
                                    )
                                  }
                                  className={`rounded-xl border px-4 py-3 text-right text-xs transition ${
                                    selected
                                      ? 'border-cyan-400 bg-cyan-400/20 font-semibold text-white'
                                      : 'border-white/15 bg-white/[0.03] text-slate-200 hover:border-white/30'
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={handleSubmitExam}
                        disabled={submittingExam}
                        className="glass-btn-primary rounded-xl px-6 py-3 text-sm font-bold"
                      >
                        {submittingExam ? 'در حال تصحیح...' : 'ثبت نهایی و دریافت نمره'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveExam(null)}
                        className="glass-btn-secondary rounded-xl px-5 py-3 text-sm font-semibold"
                      >
                        انصراف
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {examResult && (
                      <div className="glass-surface-strong space-y-5 rounded-3xl p-6 sm:p-8">
                        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                          <div className="flex items-center gap-3">
                            {examResult.passed ? (
                              <CheckCircle2 className="h-8 w-8 text-emerald-300" />
                            ) : (
                              <XCircle className="h-8 w-8 text-rose-300" />
                            )}
                            <div>
                              <h2 className="text-xl font-bold text-white">
                                {examResult.passed
                                  ? 'تبریک! شما در آزمون قبول شدید'
                                  : 'متأسفانه نمره حدنصاب کسب نشد'}
                              </h2>
                              <p className="text-xs text-slate-300 tabular-nums">
                                نمره نهایی: {examResult.scorePercent}% ({examResult.correctCount} از{' '}
                                {examResult.totalQuestions} پاسخ صحیح · حدنصاب:{' '}
                                {examResult.passingScore}%)
                              </p>
                            </div>
                          </div>
                          {examResult.certificate && (
                            <span className="font-mono text-xs font-bold text-cyan-300">
                              گواهی صادر شد: {examResult.certificate.certificateCode}
                            </span>
                          )}
                        </div>

                        <div className="space-y-3">
                          <h3 className="text-sm font-bold text-cyan-300">مرور پاسخ‌های صحیح</h3>
                          {examResult.review.map((r, idx) => (
                            <div
                              key={r.questionId}
                              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-xs"
                            >
                              <div className="font-bold text-white">
                                {idx + 1}. {r.questionText}
                              </div>
                              <div className="mt-2 text-emerald-300">
                                پاسخ صحیح: {r.options[r.correctIndex]}
                              </div>
                              {!r.isCorrect && (
                                <div className="mt-1 text-rose-300">
                                  انتخاب شما:{' '}
                                  {r.selectedIndex >= 0
                                    ? r.options[r.selectedIndex]
                                    : 'پاسخ داده نشده'}
                                </div>
                              )}
                              {r.explanation && (
                                <div className="mt-1.5 text-slate-300">{r.explanation}</div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid gap-6 md:grid-cols-2">
                      {dashboard.exams.map((ex) => (
                        <div key={ex.id} className="glass-card flex flex-col justify-between space-y-4 rounded-2xl p-6">
                          <div className="space-y-2">
                            <h3 className="text-lg font-bold text-white">{ex.title}</h3>
                            <p className="text-xs leading-relaxed text-slate-300">{ex.description}</p>
                            <div className="flex flex-wrap gap-2 text-xs text-cyan-300 tabular-nums">
                              <span>{ex.questionCount} سؤال</span>
                              <span aria-hidden="true">·</span>
                              <span>{ex.durationMinutes} دقیقه</span>
                              <span aria-hidden="true">·</span>
                              <span>حدنصاب قبولی {ex.passingScore}%</span>
                              <span aria-hidden="true">·</span>
                              <span className="text-slate-300">
                                دفعات شرکت: {ex.attemptsUsed} از {ex.maxAttempts}
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => startExam(ex.id)}
                            className="glass-btn-primary rounded-xl px-4 py-2.5 text-xs font-bold"
                          >
                            شروع آزمون آنلاین
                          </button>
                        </div>
                      ))}
                    </div>

                    {dashboard.attempts.length > 0 && (
                      <div className="glass-surface space-y-4 rounded-3xl p-6">
                        <h3 className="text-base font-bold text-white">سوابق آزمون‌های شما</h3>
                        <div className="overflow-x-auto">
                          <table className="w-full text-right text-xs">
                            <thead>
                              <tr className="border-b border-white/10 text-cyan-300">
                                <th className="py-2.5">شناسه آزمون</th>
                                <th className="py-2.5">نمره کسب‌شده</th>
                                <th className="py-2.5">نتیجه</th>
                                <th className="py-2.5">تاریخ ثبت</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/10 tabular-nums">
                              {dashboard.attempts.map((a) => (
                                <tr key={a.id}>
                                  <td className="py-2.5 font-mono">#{a.examId}</td>
                                  <td className="py-2.5 font-bold">{a.scorePercent}%</td>
                                  <td className="py-2.5">
                                    {a.passed ? (
                                      <span className="text-emerald-300">قبول</span>
                                    ) : (
                                      <span className="text-rose-300">نیاز به آزمون مجدد</span>
                                    )}
                                  </td>
                                  <td className="py-2.5 text-slate-300">
                                    {new Date(a.completedAt).toLocaleString('fa-IR')}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* 3. Orders History */}
            {tab === 'orders' && (
              <div className="glass-surface space-y-4 rounded-3xl p-6">
                <h2 className="text-lg font-bold text-white">سوابق سفارش‌ها و تراکنش‌های تلگرام</h2>
                {dashboard.orders.length === 0 ? (
                  <p className="text-sm text-slate-300">هنوز سفارشی ثبت نکرده‌اید.</p>
                ) : (
                  <div className="space-y-4">
                    {dashboard.orders.map((ord) => (
                      <div
                        key={ord.id}
                        className="glass-card flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2 text-sm">
                            <span className="font-mono font-bold text-cyan-300">{ord.orderCode}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                ord.status === 'paid'
                                  ? 'font-semibold text-emerald-300'
                                  : 'font-semibold text-amber-300'
                              }
                            >
                              {ord.status === 'paid' ? 'تأیید و فعال‌شده' : 'در انتظار پرداخت در ربات'}
                            </span>
                          </div>
                          <div className="text-xs text-slate-300 tabular-nums">
                            {formatToman(ord.totalToman)} · {ord.totalStars} XTR ·{' '}
                            {new Date(ord.createdAt).toLocaleString('fa-IR')}
                          </div>
                          {ord.telegramChargeId && (
                            <div className="font-mono text-xs text-slate-400">
                              شناسه تراکنش تلگرام: {ord.telegramChargeId}
                            </div>
                          )}
                        </div>

                        {ord.status !== 'paid' && ord.telegramDeepLink && (
                          <div className="flex flex-wrap gap-2">
                            <a
                              href={ord.telegramDeepLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="glass-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap"
                            >
                              <span>پرداخت در ربات</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() => handleCheckOrder(ord.orderCode)}
                              className="glass-btn-secondary rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap"
                            >
                              بررسی وضعیت
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 4. Certificates */}
            {tab === 'certificates' && (
              <div className="grid gap-6 md:grid-cols-2">
                {dashboard.certificates.length === 0 ? (
                  <div className="glass-surface col-span-full rounded-3xl p-10 text-center text-sm text-slate-300">
                    پس از قبولی در آزمون‌های آنلاین، گواهی آموزشی رسمی شما به‌صورت خودکار در این بخش
                    صادر می‌شود.
                  </div>
                ) : (
                  dashboard.certificates.map((cert) => (
                    <div
                      key={cert.id}
                      className="glass-surface-strong space-y-4 rounded-3xl p-6 text-center"
                    >
                      <Award className="mx-auto h-10 w-10 text-cyan-300" />
                      <div className="text-xs font-semibold text-cyan-300">
                        گواهی معتبر آکادمی آموزش تکنسین داروخانه
                      </div>
                      <h3 className="text-lg font-bold text-white">{cert.title}</h3>
                      <p className="text-sm text-slate-200">
                        اعطا شده به: <span className="font-bold text-white">{user.fullName}</span>
                      </p>
                      <div className="flex justify-center gap-4 text-xs text-slate-300 tabular-nums">
                        <span>نمره: {cert.scorePercent}%</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-cyan-300">{cert.certificateCode}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="glass-btn-secondary rounded-xl px-4 py-2 text-xs font-semibold"
                      >
                        چاپ / ذخیره گواهی
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* 5. Profile */}
            {tab === 'profile' && (
              <form
                onSubmit={handleSaveProfile}
                className="glass-surface max-w-2xl space-y-4 rounded-3xl p-6 sm:p-8"
              >
                <h2 className="text-lg font-bold text-white">ویرایش اطلاعات شخصی</h2>
                <div className="space-y-1.5">
                  <label className="block text-xs text-slate-300">نام و نام خانوادگی</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="block text-xs text-slate-300">شماره موبایل</label>
                    <input
                      type="tel"
                      dir="ltr"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs text-slate-300">نام کاربری تلگرام</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={telegramUsername}
                      onChange={(e) => setTelegramUsername(e.target.value)}
                      placeholder="username"
                      className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="glass-btn-primary rounded-xl px-6 py-2.5 text-sm font-bold"
                >
                  {savingProfile ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                </button>
              </form>
            )}

            {/* 6. Support */}
            {tab === 'support' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleSendSupport}
                  className="glass-surface space-y-4 rounded-3xl p-6 lg:col-span-5"
                >
                  <h2 className="text-lg font-bold text-white">ارسال تیکت جدید به پشتیبانی</h2>
                  <input
                    type="text"
                    required
                    value={supSubject}
                    onChange={(e) => setSupSubject(e.target.value)}
                    placeholder="موضوع پیام"
                    className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                  />
                  <textarea
                    required
                    rows={4}
                    value={supMessage}
                    onChange={(e) => setSupMessage(e.target.value)}
                    placeholder="توضیحات شما..."
                    className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                  />
                  <button
                    type="submit"
                    className="glass-btn-primary rounded-xl px-5 py-2.5 text-sm font-bold"
                  >
                    ارسال تیکت
                  </button>
                </form>

                <div className="glass-surface space-y-4 rounded-3xl p-6 lg:col-span-7">
                  <h2 className="text-lg font-bold text-white">پیام‌های قبلی و پاسخ‌های مدیر</h2>
                  {dashboard.supportMessages.length === 0 ? (
                    <p className="text-sm text-slate-300">پیامی ثبت نشده است.</p>
                  ) : (
                    <div className="space-y-3">
                      {dashboard.supportMessages.map((m) => (
                        <div key={m.id} className="glass-card space-y-2 rounded-2xl p-4">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-white">{m.subject}</span>
                            <span className="text-cyan-300">
                              {m.status === 'replied' ? 'پاسخ داده‌شده' : 'در انتظار بررسی'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300">{m.message}</p>
                          {m.adminReply && (
                            <div className="border-t border-white/10 pt-2 text-xs text-emerald-200">
                              پاسخ پشتیبانی: {m.adminReply}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )
      )}
    </div>
  );
};
