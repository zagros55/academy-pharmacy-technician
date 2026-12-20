import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookPlus,
  Bot,
  Download,
  FileQuestion,
  MessageSquare,
  Pill,
  RefreshCw,
  Settings,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react';
import { apiFetch, downloadProjectSourceZip, formatToman } from '../lib/api.ts';
import type {
  AnnouncementItem,
  CourseItem,
  LessonItem,
  OrderRecord,
  PharmacologyDrug,
  SupportMessageRecord,
  UserProfile,
} from '../types/academy.ts';

interface AdminOverviewResponse {
  analytics: {
    totalUsers: number;
    totalCourses: number;
    totalOrders: number;
    paidOrders: number;
    revenueToman: number;
    revenueStars: number;
  };
  users: UserProfile[];
  courses: Array<CourseItem & { lessons: LessonItem[] }>;
  orders: Array<OrderRecord & { userEmail: string; userName: string }>;
  exams: Array<{
    id: number;
    title: string;
    durationMinutes: number;
    passingScore: number;
    allowRetake: boolean;
    maxAttempts: number;
    questions: Array<{ id: number; questionText: string; correctIndex: number }>;
  }>;
  drugs: PharmacologyDrug[];
  supportMessages: SupportMessageRecord[];
  announcements: AnnouncementItem[];
  settings: Record<string, string>;
  auditLogs: Array<{ id: number; eventType: string; details: string; createdAt: string }>;
  telegram: {
    botUsername: string;
    tokenConfigured: boolean;
    webhookSecretConfigured: boolean;
    webhookEndpoint: string;
  };
}

interface AdminPanelProps {
  onDataMutated: () => Promise<void>;
}

type AdminTab =
  | 'analytics'
  | 'courses'
  | 'exams'
  | 'orders'
  | 'users'
  | 'pharmacology'
  | 'support'
  | 'telegram';

export const AdminPanel: React.FC<AdminPanelProps> = ({ onDataMutated }) => {
  const [tab, setTab] = useState<AdminTab>('analytics');
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloadingZip, setDownloadingZip] = useState(false);

  // Course creation state
  const [courseTitle, setCourseTitle] = useState('');
  const [courseSubtitle, setCourseSubtitle] = useState('');
  const [courseCategory, setCourseCategory] = useState<'pharmacology' | 'prescription' | 'technician' | 'bundle'>('pharmacology');
  const [courseDescription, setCourseDescription] = useState('');
  const [coursePriceToman, setCoursePriceToman] = useState(1500000);
  const [courseDiscount, setCourseDiscount] = useState(10);
  const [courseStars, setCourseStars] = useState(120);
  const [courseInstructor, setCourseInstructor] = useState('دکتر سارا محمدی');
  const [courseDuration, setCourseDuration] = useState('۱۲ ساعت آموزش');

  // Lesson upload state
  const [lessonCourseId, setLessonCourseId] = useState<number>(0);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonType, setLessonType] = useState<'video' | 'pdf'>('pdf');
  const [lessonDuration, setLessonDuration] = useState(20);
  const [lessonFree, setLessonFree] = useState(false);
  const [lessonFileBase64, setLessonFileBase64] = useState<string | undefined>(undefined);
  const [lessonFileName, setLessonFileName] = useState<string>('');

  // Exam & question creation state
  const [examTitle, setExamTitle] = useState('');
  const [examDesc, setExamDesc] = useState('');
  const [examDuration, setExamDuration] = useState(15);
  const [examPassing, setExamPassing] = useState(70);
  const [qExamId, setQExamId] = useState<number>(0);
  const [qText, setQText] = useState('');
  const [qOpt0, setQOpt0] = useState('');
  const [qOpt1, setQOpt1] = useState('');
  const [qOpt2, setQOpt2] = useState('');
  const [qOpt3, setQOpt3] = useState('');
  const [qCorrect, setQCorrect] = useState(0);
  const [qExplanation, setQExplanation] = useState('');

  // Drug form state
  const [drugGroup, setDrugGroup] = useState('آنتی‌بیوتیک‌ها');
  const [drugGeneric, setDrugGeneric] = useState('');
  const [drugBrands, setDrugBrands] = useState('');
  const [drugForms, setDrugForms] = useState('');
  const [drugUses, setDrugUses] = useState('');
  const [drugNotes, setDrugNotes] = useState('');

  // Support reply & Announcement state
  const [replyText, setReplyText] = useState<Record<number, string>>({});
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');

  // Site settings & Telegram webhook state
  const [settingsDraft, setSettingsDraft] = useState<Record<string, string>>({});
  const [webhookUrl, setWebhookUrl] = useState('');
  const [botLiveInfo, setBotLiveInfo] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<AdminOverviewResponse>('/api/admin/overview', {}, true);
      setOverview(data);
      setSettingsDraft(data.settings);
      if (data.courses[0] && lessonCourseId === 0) {
        setLessonCourseId(data.courses[0].id);
      }
      if (data.exams[0] && qExamId === 0) {
        setQExamId(data.exams[0].id);
      }
      if (data.telegram.webhookEndpoint && !webhookUrl) {
        setWebhookUrl(data.telegram.webhookEndpoint);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در بارگذاری پنل مدیریت');
    } finally {
      setLoading(false);
    }
  }, [lessonCourseId, qExamId, webhookUrl]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLessonFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLessonFileBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setError(null);
    try {
      await apiFetch(
        '/api/admin/courses',
        {
          method: 'POST',
          body: JSON.stringify({
            title: courseTitle,
            subtitle: courseSubtitle,
            category: courseCategory,
            description: courseDescription,
            priceToman: Number(coursePriceToman),
            discountPercent: Number(courseDiscount),
            priceStars: Number(courseStars),
            coverImage: '/src/assets/images/course_pharmacology_1797601968431.jpg',
            instructor: courseInstructor,
            durationLabel: courseDuration,
            level: 'تخصصی',
            syllabus: ['فصل اول: مبانی و اصول', 'فصل دوم: تمرین‌های کاربردی داروخانه'],
            isPublished: true,
            isFeatured: true,
          }),
        },
        true,
      );
      setCourseTitle('');
      setCourseSubtitle('');
      setCourseDescription('');
      setNotice('بسته آموزشی جدید در پایگاه داده ثبت شد.');
      await loadOverview();
      await onDataMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت دوره');
    }
  };

  const handleDeleteCourse = async (id: number) => {
    try {
      await apiFetch(`/api/admin/courses/${id}`, { method: 'DELETE' }, true);
      setNotice('بسته آموزشی حذف شد.');
      await loadOverview();
      await onDataMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حذف انجام نشد');
    }
  };

  const handleAddLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonCourseId) return;
    try {
      await apiFetch(
        '/api/admin/lessons',
        {
          method: 'POST',
          body: JSON.stringify({
            courseId: Number(lessonCourseId),
            title: lessonTitle,
            lessonType,
            durationMinutes: Number(lessonDuration),
            isFreePreview: lessonFree,
            fileName: lessonFileName || undefined,
            fileBase64: lessonFileBase64,
            summary: 'محتوای آموزشی بارگذاری‌شده توسط مدیریت آکادمی',
          }),
        },
        true,
      );
      setLessonTitle('');
      setLessonFileBase64(undefined);
      setLessonFileName('');
      setNotice('درس و فایل آموزشی با موفقیت افزوده شد.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در افزودن درس');
    }
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(
        '/api/admin/exams',
        {
          method: 'POST',
          body: JSON.stringify({
            title: examTitle,
            description: examDesc,
            durationMinutes: Number(examDuration),
            passingScore: Number(examPassing),
            allowRetake: true,
            maxAttempts: 5,
          }),
        },
        true,
      );
      setExamTitle('');
      setExamDesc('');
      setNotice('آزمون جدید ایجاد شد.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ایجاد آزمون');
    }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qExamId) return;
    try {
      await apiFetch(
        `/api/admin/exams/${qExamId}/questions`,
        {
          method: 'POST',
          body: JSON.stringify({
            questionText: qText,
            options: [qOpt0, qOpt1, qOpt2, qOpt3],
            correctIndex: Number(qCorrect),
            explanation: qExplanation,
          }),
        },
        true,
      );
      setQText('');
      setQOpt0('');
      setQOpt1('');
      setQOpt2('');
      setQOpt3('');
      setQExplanation('');
      setNotice('سؤال چهارگزینه‌ای به بانک آزمون اضافه شد.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت سؤال');
    }
  };

  const handleToggleUserRole = async (u: UserProfile) => {
    const nextRole = u.role === 'admin' ? 'student' : 'admin';
    try {
      await apiFetch(
        `/api/admin/users/${u.id}`,
        { method: 'PATCH', body: JSON.stringify({ role: nextRole }) },
        true,
      );
      setNotice(`نقش کاربر ${u.email} به ${nextRole} تغییر یافت.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تغییر نقش انجام نشد');
    }
  };

  const handleToggleUserActive = async (u: UserProfile) => {
    try {
      await apiFetch(
        `/api/admin/users/${u.id}`,
        { method: 'PATCH', body: JSON.stringify({ isActive: !u.isActive }) },
        true,
      );
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تغییر وضعیت انجام نشد');
    }
  };

  const handleCreateDrug = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(
        '/api/admin/drugs',
        {
          method: 'POST',
          body: JSON.stringify({
            drugGroup,
            genericName: drugGeneric,
            brandNames: drugBrands,
            dosageForms: drugForms,
            educationalUses: drugUses,
            keyNotes: drugNotes,
          }),
        },
        true,
      );
      setDrugGeneric('');
      setDrugBrands('');
      setDrugForms('');
      setDrugUses('');
      setDrugNotes('');
      setNotice('داروی جدید به بانک داروشناسی اضافه شد.');
      await loadOverview();
      await onDataMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت دارو ناموفق بود');
    }
  };

  const handleReplySupport = async (id: number) => {
    const reply = replyText[id];
    if (!reply) return;
    try {
      await apiFetch(
        `/api/admin/support/${id}/reply`,
        { method: 'POST', body: JSON.stringify({ adminReply: reply }) },
        true,
      );
      setNotice('پاسخ پشتیبانی ثبت شد.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت پاسخ ناموفق بود');
    }
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(
        '/api/admin/announcements',
        { method: 'POST', body: JSON.stringify({ title: annTitle, body: annBody }) },
        true,
      );
      setAnnTitle('');
      setAnnBody('');
      setNotice('اطلاعیه جدید منتشر شد.');
      await loadOverview();
      await onDataMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'انتشار اطلاعیه ناموفق بود');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(
        '/api/admin/settings',
        { method: 'PUT', body: JSON.stringify(settingsDraft) },
        true,
      );
      setNotice('تنظیمات و هویت بصری آکادمی ذخیره شد.');
      await onDataMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ذخیره تنظیمات');
    }
  };

  const handleCheckBotStatus = async () => {
    try {
      const res = await apiFetch<{ configured: boolean; message?: string; me?: { ok: boolean; result?: { username?: string } } }>(
        '/api/admin/telegram/status',
        {},
        true,
      );
      if (!res.configured) {
        setBotLiveInfo(res.message || 'توکن ربات تنظیم نشده است.');
      } else if (res.me?.ok) {
        setBotLiveInfo(`اتصال فعال با ربات @${res.me.result?.username || 'Packigmedicalbot'}`);
      } else {
        setBotLiveInfo('پاسخ نامعتبر از Telegram Bot API دریافت شد.');
      }
    } catch (err) {
      setBotLiveInfo(err instanceof Error ? err.message : 'خطا در بررسی وضعیت ربات');
    }
  };

  const handleSetWebhook = async () => {
    try {
      const res = await apiFetch<{ webhookUrl: string }>(
        '/api/admin/telegram/set-webhook',
        { method: 'POST', body: JSON.stringify({ webhookUrl }) },
        true,
      );
      setNotice(`وب‌هوک ربات تلگرام با موفقیت روی ${res.webhookUrl} ثبت شد.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت وب‌هوک ناموفق بود');
    }
  };

  const handleDownloadSourceZip = async () => {
    setDownloadingZip(true);
    setNotice(null);
    setError(null);
    try {
      await downloadProjectSourceZip();
      setNotice('فایل ZIP سورس پروژه (بدون کلیدهای محرمانه و فایل‌های .env) دانلود شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در دانلود فایل ZIP سورس');
    } finally {
      setDownloadingZip(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      <div className="glass-surface-strong flex flex-col justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center">
        <div>
          <div className="text-xs font-semibold text-cyan-300">کنسول مدیریت آکادمی</div>
          <h1 className="mt-1 text-2xl font-extrabold text-white">
            پنل جامع مدیریت و پیکربندی سیستم
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleDownloadSourceZip}
            disabled={downloadingZip}
            className="glass-btn-primary flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{downloadingZip ? 'در حال آماده‌سازی ZIP...' : 'دانلود سورس کامل (ZIP)'}</span>
          </button>
          <button
            type="button"
            onClick={loadOverview}
            className="glass-btn-secondary flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>بروزرسانی داده‌ها</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'analytics', label: 'گزارش فروش و رویدادها', icon: BarChart3 },
          { id: 'courses', label: 'بسته‌ها و فایل‌ها', icon: BookPlus },
          { id: 'exams', label: 'آزمون‌ها و سؤالات', icon: FileQuestion },
          { id: 'orders', label: 'سفارش‌ها و پرداخت‌ها', icon: ShoppingBag },
          { id: 'users', label: 'کاربران و سطح دسترسی', icon: Users },
          { id: 'pharmacology', label: 'بانک داروشناسی', icon: Pill },
          { id: 'support', label: 'پیام‌ها و اطلاعیه‌ها', icon: MessageSquare },
          { id: 'telegram', label: 'ربات تلگرام و تنظیمات', icon: Bot },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as AdminTab)}
              className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold whitespace-nowrap ${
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
        <div className="glass-surface rounded-2xl border-emerald-400/40 bg-emerald-500/15 p-4 text-sm text-emerald-100">
          {notice}
        </div>
      )}
      {error && (
        <div className="glass-surface rounded-2xl border-rose-400/40 bg-rose-500/15 p-4 text-sm text-rose-100">
          {error}
        </div>
      )}

      {overview && (
        <>
          {/* 1. Analytics */}
          {tab === 'analytics' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="glass-card rounded-2xl p-5">
                  <div className="text-xs text-slate-400">درآمد ریالی تأییدشده</div>
                  <div className="mt-2 text-xl font-extrabold text-white tabular-nums">
                    {formatToman(overview.analytics.revenueToman)}
                  </div>
                </div>
                <div className="glass-card rounded-2xl p-5">
                  <div className="text-xs text-slate-400">درآمد Telegram Stars</div>
                  <div className="mt-2 text-xl font-extrabold text-cyan-300 tabular-nums">
                    {overview.analytics.revenueStars} XTR
                  </div>
                </div>
                <div className="glass-card rounded-2xl p-5">
                  <div className="text-xs text-slate-400">سفارش‌های موفق</div>
                  <div className="mt-2 text-xl font-extrabold text-white tabular-nums">
                    {overview.analytics.paidOrders} از {overview.analytics.totalOrders}
                  </div>
                </div>
                <div className="glass-card rounded-2xl p-5">
                  <div className="text-xs text-slate-400">کل کاربران و دانشجویان</div>
                  <div className="mt-2 text-xl font-extrabold text-cyan-300 tabular-nums">
                    {overview.analytics.totalUsers} نفر
                  </div>
                </div>
              </div>

              <div className="glass-surface space-y-4 rounded-3xl p-6">
                <h2 className="text-lg font-bold text-white">گزارش رویدادهای امنیتی و سیستم</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-cyan-300">
                        <th className="py-2.5">رویداد</th>
                        <th className="py-2.5">جزئیات</th>
                        <th className="py-2.5">زمان</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10 tabular-nums">
                      {overview.auditLogs.map((log) => (
                        <tr key={log.id}>
                          <td className="py-2.5 font-mono text-cyan-300">{log.eventType}</td>
                          <td className="py-2.5 text-slate-200">{log.details}</td>
                          <td className="py-2.5 text-slate-400">
                            {new Date(log.createdAt).toLocaleString('fa-IR')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 2. Courses & Lesson File Uploads */}
          {tab === 'courses' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <form
                onSubmit={handleCreateCourse}
                className="glass-surface space-y-4 rounded-3xl p-6 lg:col-span-6"
              >
                <h2 className="text-lg font-bold text-white">تعریف بسته آموزشی جدید</h2>
                <input
                  type="text"
                  required
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                  placeholder="عنوان بسته آموزشی"
                  className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                />
                <input
                  type="text"
                  required
                  value={courseSubtitle}
                  onChange={(e) => setCourseSubtitle(e.target.value)}
                  placeholder="زیرعنوان کوتاه"
                  className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    value={courseCategory}
                    onChange={(e) =>
                      setCourseCategory(
                        e.target.value as 'pharmacology' | 'prescription' | 'technician' | 'bundle',
                      )
                    }
                    className="glass-input rounded-xl px-4 py-2.5 text-sm"
                  >
                    <option value="pharmacology">داروشناسی</option>
                    <option value="prescription">نسخه‌خوانی</option>
                    <option value="technician">مهارت‌های تکنسین</option>
                    <option value="bundle">OTC و بسته جامع</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={courseDuration}
                    onChange={(e) => setCourseDuration(e.target.value)}
                    placeholder="مدت زمان دوره"
                    className="glass-input rounded-xl px-4 py-2.5 text-sm"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    type="number"
                    required
                    value={coursePriceToman}
                    onChange={(e) => setCoursePriceToman(Number(e.target.value))}
                    placeholder="قیمت (تومان)"
                    className="glass-input rounded-xl px-4 py-2.5 text-sm tabular-nums"
                  />
                  <input
                    type="number"
                    min={0}
                    max={90}
                    value={courseDiscount}
                    onChange={(e) => setCourseDiscount(Number(e.target.value))}
                    placeholder="درصد تخفیف"
                    className="glass-input rounded-xl px-4 py-2.5 text-sm tabular-nums"
                  />
                  <input
                    type="number"
                    min={1}
                    value={courseStars}
                    onChange={(e) => setCourseStars(Number(e.target.value))}
                    placeholder="قیمت XTR"
                    className="glass-input rounded-xl px-4 py-2.5 text-sm tabular-nums"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={courseInstructor}
                  onChange={(e) => setCourseInstructor(e.target.value)}
                  placeholder="نام مدرس"
                  className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                />
                <textarea
                  rows={3}
                  required
                  value={courseDescription}
                  onChange={(e) => setCourseDescription(e.target.value)}
                  placeholder="توضیحات کامل دوره..."
                  className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                />
                <button type="submit" className="glass-btn-primary rounded-xl px-5 py-2.5 text-sm font-bold">
                  ثبت بسته آموزشی
                </button>
              </form>

              <form
                onSubmit={handleAddLesson}
                className="glass-surface space-y-4 rounded-3xl p-6 lg:col-span-6"
              >
                <h2 className="text-lg font-bold text-white">بارگذاری ویدئو یا جزوه PDF برای دوره</h2>
                <select
                  value={lessonCourseId}
                  onChange={(e) => setLessonCourseId(Number(e.target.value))}
                  className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                >
                  {overview.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  placeholder="عنوان جلسه یا جزوه"
                  className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    value={lessonType}
                    onChange={(e) => setLessonType(e.target.value as 'video' | 'pdf')}
                    className="glass-input rounded-xl px-4 py-2.5 text-sm"
                  >
                    <option value="pdf">فایل PDF جزوه</option>
                    <option value="video">جلسه ویدئویی</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={lessonDuration}
                    onChange={(e) => setLessonDuration(Number(e.target.value))}
                    placeholder="مدت (دقیقه)"
                    className="glass-input rounded-xl px-4 py-2.5 text-sm tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs text-slate-300">انتخاب فایل برای آپلود امن (اختیاری)</label>
                  <input
                    type="file"
                    onChange={handleFileChange}
                    className="glass-input w-full rounded-xl px-3 py-2 text-xs"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-200">
                  <input
                    type="checkbox"
                    checked={lessonFree}
                    onChange={(e) => setLessonFree(e.target.checked)}
                  />
                  <span>قابل مشاهده به‌عنوان پیش‌نمایش رایگان</span>
                </label>
                <button type="submit" className="glass-btn-primary rounded-xl px-5 py-2.5 text-sm font-bold">
                  افزودن جلسه به دوره
                </button>
              </form>

              <div className="glass-surface space-y-3 rounded-3xl p-6 lg:col-span-12">
                <h2 className="text-lg font-bold text-white">لیست بسته‌های موجود</h2>
                {overview.courses.map((c) => (
                  <div
                    key={c.id}
                    className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4"
                  >
                    <div>
                      <div className="text-sm font-bold text-white">{c.title}</div>
                      <div className="mt-1 text-xs text-slate-300 tabular-nums">
                        {formatToman(c.priceToman)} · تخفیف {c.discountPercent}% · {c.priceStars} XTR ·{' '}
                        {c.lessons.length} جلسه
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteCourse(c.id)}
                      className="glass-btn-secondary flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>حذف</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Exams & Question Bank */}
          {tab === 'exams' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <form
                onSubmit={handleCreateExam}
                className="glass-surface space-y-4 rounded-3xl p-6 lg:col-span-5"
              >
                <h2 className="text-lg font-bold text-white">ایجاد آزمون جدید</h2>
                <input
                  type="text"
                  required
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  placeholder="عنوان آزمون"
                  className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                />
                <textarea
                  rows={3}
                  required
                  value={examDesc}
                  onChange={(e) => setExamDesc(e.target.value)}
                  placeholder="توضیحات آزمون"
                  className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="number"
                    min={1}
                    value={examDuration}
                    onChange={(e) => setExamDuration(Number(e.target.value))}
                    placeholder="زمان (دقیقه)"
                    className="glass-input rounded-xl px-4 py-2.5 text-sm tabular-nums"
                  />
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={examPassing}
                    onChange={(e) => setExamPassing(Number(e.target.value))}
                    placeholder="حدنصاب قبولی (%)"
                    className="glass-input rounded-xl px-4 py-2.5 text-sm tabular-nums"
                  />
                </div>
                <button type="submit" className="glass-btn-primary rounded-xl px-5 py-2.5 text-sm font-bold">
                  ثبت آزمون
                </button>
              </form>

              <form
                onSubmit={handleAddQuestion}
                className="glass-surface space-y-3 rounded-3xl p-6 lg:col-span-7"
              >
                <h2 className="text-lg font-bold text-white">افزودن سؤال به بانک سؤالات</h2>
                <select
                  value={qExamId}
                  onChange={(e) => setQExamId(Number(e.target.value))}
                  className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                >
                  {overview.exams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.title} ({ex.questions.length} سؤال)
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  placeholder="متن سؤال"
                  className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                />
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={qOpt0}
                    onChange={(e) => setQOpt0(e.target.value)}
                    placeholder="گزینه ۱"
                    className="glass-input rounded-xl px-3.5 py-2 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={qOpt1}
                    onChange={(e) => setQOpt1(e.target.value)}
                    placeholder="گزینه ۲"
                    className="glass-input rounded-xl px-3.5 py-2 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={qOpt2}
                    onChange={(e) => setQOpt2(e.target.value)}
                    placeholder="گزینه ۳"
                    className="glass-input rounded-xl px-3.5 py-2 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={qOpt3}
                    onChange={(e) => setQOpt3(e.target.value)}
                    placeholder="گزینه ۴"
                    className="glass-input rounded-xl px-3.5 py-2 text-xs"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    value={qCorrect}
                    onChange={(e) => setQCorrect(Number(e.target.value))}
                    className="glass-input rounded-xl px-4 py-2 text-xs"
                  >
                    <option value={0}>گزینه صحیح: ۱</option>
                    <option value={1}>گزینه صحیح: ۲</option>
                    <option value={2}>گزینه صحیح: ۳</option>
                    <option value={3}>گزینه صحیح: ۴</option>
                  </select>
                  <input
                    type="text"
                    value={qExplanation}
                    onChange={(e) => setQExplanation(e.target.value)}
                    placeholder="توضیح پاسخ صحیح (اختیاری)"
                    className="glass-input rounded-xl px-3.5 py-2 text-xs"
                  />
                </div>
                <button type="submit" className="glass-btn-primary rounded-xl px-5 py-2.5 text-sm font-bold">
                  افزودن سؤال
                </button>
              </form>
            </div>
          )}

          {/* 4. Orders */}
          {tab === 'orders' && (
            <div className="glass-surface space-y-4 rounded-3xl p-6">
              <h2 className="text-lg font-bold text-white">مدیریت سفارش‌ها و پرداخت‌های تلگرام</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-cyan-300">
                      <th className="py-2.5">کد سفارش</th>
                      <th className="py-2.5">دانشجو</th>
                      <th className="py-2.5">مبلغ</th>
                      <th className="py-2.5">وضعیت</th>
                      <th className="py-2.5">شناسه تراکنش تلگرام</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 tabular-nums">
                    {overview.orders.map((o) => (
                      <tr key={o.id}>
                        <td className="py-3 font-mono text-cyan-300">{o.orderCode}</td>
                        <td className="py-3">
                          {o.userName} ({o.userEmail})
                        </td>
                        <td className="py-3">
                          {formatToman(o.totalToman)} / {o.totalStars} XTR
                        </td>
                        <td className="py-3">
                          <span
                            className={
                              o.status === 'paid' ? 'text-emerald-300' : 'text-amber-300'
                            }
                          >
                            {o.status}
                          </span>
                        </td>
                        <td className="py-3 font-mono text-slate-400">
                          {o.telegramChargeId || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 5. Users & Roles */}
          {tab === 'users' && (
            <div className="glass-surface space-y-4 rounded-3xl p-6">
              <h2 className="text-lg font-bold text-white">کاربران و سطح دسترسی</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-cyan-300">
                      <th className="py-2.5">نام</th>
                      <th className="py-2.5">ایمیل</th>
                      <th className="py-2.5">نقش</th>
                      <th className="py-2.5">وضعیت</th>
                      <th className="py-2.5">اقدام</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {overview.users.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 font-semibold text-white">{u.fullName}</td>
                        <td className="py-3 font-mono text-slate-300" dir="ltr">
                          {u.email}
                        </td>
                        <td className="py-3 text-cyan-300">{u.role}</td>
                        <td className="py-3">{u.isActive ? 'فعال' : 'غیرفعال'}</td>
                        <td className="flex gap-2 py-3">
                          <button
                            type="button"
                            onClick={() => handleToggleUserRole(u)}
                            className="glass-btn-secondary rounded-lg px-2.5 py-1 text-xs"
                          >
                            تغییر نقش
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleUserActive(u)}
                            className="glass-btn-secondary rounded-lg px-2.5 py-1 text-xs"
                          >
                            {u.isActive ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 6. Pharmacology Bank */}
          {tab === 'pharmacology' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <form
                onSubmit={handleCreateDrug}
                className="glass-surface space-y-3 rounded-3xl p-6 lg:col-span-5"
              >
                <h2 className="text-lg font-bold text-white">افزودن دارو به بانک داروشناسی</h2>
                <input
                  type="text"
                  required
                  value={drugGroup}
                  onChange={(e) => setDrugGroup(e.target.value)}
                  placeholder="گروه دارویی"
                  className="glass-input w-full rounded-xl px-4 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  value={drugGeneric}
                  onChange={(e) => setDrugGeneric(e.target.value)}
                  placeholder="نام ژنریک"
                  className="glass-input w-full rounded-xl px-4 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  value={drugBrands}
                  onChange={(e) => setDrugBrands(e.target.value)}
                  placeholder="نام‌های تجاری"
                  className="glass-input w-full rounded-xl px-4 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  value={drugForms}
                  onChange={(e) => setDrugForms(e.target.value)}
                  placeholder="اشکال دارویی"
                  className="glass-input w-full rounded-xl px-4 py-2 text-sm"
                />
                <textarea
                  rows={2}
                  required
                  value={drugUses}
                  onChange={(e) => setDrugUses(e.target.value)}
                  placeholder="کاربردهای آموزشی"
                  className="glass-input w-full rounded-xl px-4 py-2 text-sm"
                />
                <textarea
                  rows={2}
                  required
                  value={drugNotes}
                  onChange={(e) => setDrugNotes(e.target.value)}
                  placeholder="نکات مهم و تداخلات"
                  className="glass-input w-full rounded-xl px-4 py-2 text-sm"
                />
                <button type="submit" className="glass-btn-primary rounded-xl px-5 py-2.5 text-sm font-bold">
                  ثبت دارو
                </button>
              </form>

              <div className="glass-surface space-y-3 rounded-3xl p-6 lg:col-span-7">
                <h2 className="text-lg font-bold text-white">
                  داروهای ثبت‌شده ({overview.drugs.length})
                </h2>
                <div className="max-h-96 space-y-2.5 overflow-y-auto pl-1">
                  {overview.drugs.map((d) => (
                    <div key={d.id} className="glass-card rounded-2xl p-3.5 text-xs">
                      <div className="font-bold text-white">{d.genericName}</div>
                      <div className="mt-0.5 text-cyan-300">{d.drugGroup}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 7. Support & Announcements */}
          {tab === 'support' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <form
                onSubmit={handlePublishAnnouncement}
                className="glass-surface space-y-3 rounded-3xl p-6 lg:col-span-5"
              >
                <h2 className="text-lg font-bold text-white">انتشار اطلاعیه سراسری</h2>
                <input
                  type="text"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="عنوان اطلاعیه"
                  className="glass-input w-full rounded-xl px-4 py-2 text-sm"
                />
                <textarea
                  rows={3}
                  required
                  value={annBody}
                  onChange={(e) => setAnnBody(e.target.value)}
                  placeholder="متن اطلاعیه..."
                  className="glass-input w-full rounded-xl px-4 py-2 text-sm"
                />
                <button type="submit" className="glass-btn-primary rounded-xl px-5 py-2.5 text-sm font-bold">
                  انتشار اطلاعیه
                </button>
              </form>

              <div className="glass-surface space-y-3 rounded-3xl p-6 lg:col-span-7">
                <h2 className="text-lg font-bold text-white">پیام‌های پشتیبانی کاربران</h2>
                {overview.supportMessages.map((msg) => (
                  <div key={msg.id} className="glass-card space-y-2 rounded-2xl p-4 text-xs">
                    <div className="flex justify-between">
                      <span className="font-bold text-white">
                        {msg.subject} — {msg.senderName}
                      </span>
                      <span className="text-cyan-300">{msg.status}</span>
                    </div>
                    <p className="text-slate-300">{msg.message}</p>
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={replyText[msg.id] ?? msg.adminReply ?? ''}
                        onChange={(e) =>
                          setReplyText((prev) => ({ ...prev, [msg.id]: e.target.value }))
                        }
                        placeholder="پاسخ مدیر..."
                        className="glass-input flex-1 rounded-xl px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleReplySupport(msg.id)}
                        className="glass-btn-primary rounded-xl px-3.5 py-1.5 text-xs font-bold"
                      >
                        ثبت پاسخ
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 8. Telegram Bot & Site Identity Settings */}
          {tab === 'telegram' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="glass-surface space-y-4 rounded-3xl p-6 lg:col-span-6">
                <div className="flex items-center gap-2 text-cyan-300">
                  <Bot className="h-5 w-5" />
                  <h2 className="text-lg font-bold text-white">
                    اتصال ربات تلگرام @{overview.telegram.botUsername}
                  </h2>
                </div>

                <div className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-xs">
                  <div>
                    وضعیت توکن ربات (TELEGRAM_BOT_TOKEN):{' '}
                    <span
                      className={
                        overview.telegram.tokenConfigured ? 'text-emerald-300' : 'text-amber-300'
                      }
                    >
                      {overview.telegram.tokenConfigured
                        ? 'تنظیم‌شده در متغیرهای محیطی سرور'
                        : 'تنظیم‌نشده — از بخش Secrets مقدار TELEGRAM_BOT_TOKEN را وارد کنید'}
                    </span>
                  </div>
                  <div>
                    امنیت وب‌هوک (TELEGRAM_WEBHOOK_SECRET):{' '}
                    <span className="text-slate-200">
                      {overview.telegram.webhookSecretConfigured ? 'فعال' : 'تنظیم‌نشده'}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs text-slate-300">آدرس Webhook سرور</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    className="glass-input w-full rounded-xl px-4 py-2 text-xs font-mono"
                  />
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleCheckBotStatus}
                    className="glass-btn-secondary rounded-xl px-4 py-2.5 text-xs font-semibold"
                  >
                    تست اتصال با Telegram API
                  </button>
                  <button
                    type="button"
                    onClick={handleSetWebhook}
                    className="glass-btn-primary rounded-xl px-4 py-2.5 text-xs font-bold"
                  >
                    ثبت خودکار Webhook
                  </button>
                </div>

                {botLiveInfo && (
                  <div className="rounded-xl border border-cyan-400/35 bg-cyan-500/10 p-3 text-xs text-cyan-100">
                    {botLiveInfo}
                  </div>
                )}
              </div>

              <form
                onSubmit={handleSaveSettings}
                className="glass-surface space-y-4 rounded-3xl p-6 lg:col-span-6"
              >
                <div className="flex items-center gap-2 text-cyan-300">
                  <Settings className="h-5 w-5" />
                  <h2 className="text-lg font-bold text-white">تنظیمات سایت، لوگو و محتوا</h2>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs text-slate-300">نام فارسی آکادمی</label>
                  <input
                    type="text"
                    value={settingsDraft['academy_name_fa'] || ''}
                    onChange={(e) =>
                      setSettingsDraft((p) => ({ ...p, academy_name_fa: e.target.value }))
                    }
                    className="glass-input w-full rounded-xl px-4 py-2 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs text-slate-300">نام انگلیسی آکادمی</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={settingsDraft['academy_name_en'] || ''}
                    onChange={(e) =>
                      setSettingsDraft((p) => ({ ...p, academy_name_en: e.target.value }))
                    }
                    className="glass-input w-full rounded-xl px-4 py-2 text-sm"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="block text-xs text-slate-300">ایمیل پشتیبانی</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={settingsDraft['support_email'] || ''}
                      onChange={(e) =>
                        setSettingsDraft((p) => ({ ...p, support_email: e.target.value }))
                      }
                      className="glass-input w-full rounded-xl px-4 py-2 text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs text-slate-300">رنگ تأکید لوگو</label>
                    <input
                      type="color"
                      value={settingsDraft['logo_accent_color'] || '#22d3ee'}
                      onChange={(e) =>
                        setSettingsDraft((p) => ({ ...p, logo_accent_color: e.target.value }))
                      }
                      className="glass-input h-10 w-full rounded-xl px-2 py-1"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs text-slate-300">متن معرفی صفحه درباره ما</label>
                  <textarea
                    rows={3}
                    value={settingsDraft['about_summary'] || ''}
                    onChange={(e) =>
                      setSettingsDraft((p) => ({ ...p, about_summary: e.target.value }))
                    }
                    className="glass-input w-full rounded-xl px-4 py-2 text-sm"
                  />
                </div>
                <button type="submit" className="glass-btn-primary rounded-xl px-5 py-2.5 text-sm font-bold">
                  ذخیره تنظیمات سایت
                </button>
              </form>
            </div>
          )}
        </>
      )}
    </div>
  );
};
