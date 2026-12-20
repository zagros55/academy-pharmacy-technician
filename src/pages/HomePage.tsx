import React from 'react';
import {
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  FileSpreadsheet,
  Pill,
  Send,
  ShieldCheck,
  ShoppingCart,
} from 'lucide-react';
import { formatToman, getCategoryLabel } from '../lib/api.ts';
import type { AcademyBootstrapData, CourseItem, PageRoute } from '../types/academy.ts';

interface HomePageProps {
  data: AcademyBootstrapData;
  onNavigate: (page: PageRoute, courseId?: number) => void;
  onAddToCart: (course: CourseItem) => void;
  enrolledCourseIds: number[];
}

export const HomePage: React.FC<HomePageProps> = ({
  data,
  onNavigate,
  onAddToCart,
  enrolledCourseIds,
}) => {
  const academyNameFa =
    data.settings['academy_name_fa'] || 'آکادمی آموزش تکنسین داروخانه';
  const academyNameEn =
    data.settings['academy_name_en'] || 'PHARMACY TECHNICIAN EDUCATION ACADEMY';
  const botUsername = data.settings['telegram_bot_username'] || 'Packigmedicalbot';
  const featuredCourses = data.courses.filter((c) => c.isFeatured).slice(0, 4);

  return (
    <div className="space-y-14 pb-16">
      {/* Announcements strip if active */}
      {data.announcements.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
          <div className="glass-surface flex flex-col justify-between gap-3 rounded-2xl px-5 py-3.5 sm:flex-row sm:items-center">
            <div className="text-sm text-slate-200">
              <span className="font-semibold text-cyan-300">{data.announcements[0]!.title}: </span>
              <span className="text-slate-300">{data.announcements[0]!.body}</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('store')}
              className="glass-btn-secondary shrink-0 self-start rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap sm:self-auto"
            >
              مشاهده دوره‌ها
            </button>
          </div>
        </section>
      )}

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="glass-surface-strong relative overflow-hidden rounded-3xl">
          <img
            src="/src/assets/images/hero_pharmacy_academy_1797601969666.jpg"
            alt="آزمایشگاه و فضای آموزشی آکادمی تکنسین داروخانه"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div
            className="absolute inset-0 bg-gradient-to-l from-[#040c1a]/95 via-[#061327]/85 to-[#071936]/70"
            aria-hidden="true"
          />

          <div className="relative grid items-stretch gap-8 p-7 sm:p-12 lg:grid-cols-12">
            <div className="flex flex-col justify-center space-y-6 lg:col-span-7">
              <div className="text-xs font-medium tracking-wider text-cyan-300">
                {academyNameEn}
              </div>
              <h1 className="text-3xl leading-tight font-extrabold text-white sm:text-4xl lg:text-5xl">
                {academyNameFa}
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
                مسیر استاندارد و عملی یادگیری داروشناسی بالینی، نسخه‌خوانی دقیق، اصول انبارداری
                داروخانه و آمادگی ورود به بازار کار با آزمون‌های آنلاین، گواهی معتبر و فعال‌سازی
                خودکار دوره‌ها از طریق ربات تلگرام{' '}
                <span className="font-mono text-cyan-300">@{botUsername}</span>.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('store')}
                  className="glass-btn-primary flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold whitespace-nowrap"
                >
                  <span>مشاهده بسته‌های آموزشی</span>
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="glass-btn-secondary rounded-xl px-5 py-3 text-sm font-semibold whitespace-nowrap"
                >
                  درباره آکادمی و پشتیبانی
                </button>
              </div>
            </div>

            <div className="flex items-center justify-center lg:col-span-5">
              <div className="glass-card flex w-full max-w-sm flex-col items-center rounded-3xl p-6 text-center">
                <img
                  src="/src/assets/images/academy_glass_emblem_1797601969925.jpg"
                  alt="نشان شیشه‌ای سه‌بعدی آکادمی تکنسین داروخانه"
                  referrerPolicy="no-referrer"
                  className="h-56 w-56 rounded-2xl border border-white/20 object-cover shadow-2xl"
                />
                <div className="mt-4 space-y-1">
                  <div className="text-sm font-bold text-white">آموزش علمی، استاندارد و شیشه‌ای</div>
                  <div className="text-xs text-slate-300">
                    پیش‌نمایش رایگان · آزمون آنلاین · گواهی پایان دوره
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column KPI Strip below Hero */}
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="glass-card rounded-2xl p-5">
            <div className="text-xs text-slate-400">بسته‌های آموزشی تخصصی</div>
            <div className="mt-2 text-2xl font-bold text-white tabular-nums">
              {data.stats.coursesCount.toLocaleString('fa-IR')} دوره فعال
            </div>
          </div>
          <div className="glass-card rounded-2xl p-5">
            <div className="text-xs text-slate-400">بانک آموزشی داروشناسی</div>
            <div className="mt-2 text-2xl font-bold text-cyan-300 tabular-nums">
              {data.stats.drugsCount.toLocaleString('fa-IR')} قلم دارویی
            </div>
          </div>
          <div className="glass-card rounded-2xl p-5">
            <div className="text-xs text-slate-400">پرونده‌های تمرین نسخه‌خوانی</div>
            <div className="mt-2 text-2xl font-bold text-white tabular-nums">
              {data.stats.prescriptionsCount.toLocaleString('fa-IR')} نسخه بالینی
            </div>
          </div>
          <div className="glass-card rounded-2xl p-5">
            <div className="text-xs text-slate-400">بانک آزمون سنجش مهارت</div>
            <div className="mt-2 text-2xl font-bold text-cyan-300 tabular-nums">
              {data.stats.questionsCount.toLocaleString('fa-IR')} پرسش چهارگزینه‌ای
            </div>
          </div>
        </div>
      </section>

      {/* Featured / Best-selling Courses */}
      <section className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-white sm:text-3xl">
              دوره‌ها و بسته‌های آموزشی پرفروش
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              امکان مشاهده پیش‌نمایش رایگان پیش از خرید و فعال‌سازی آنی پس از پرداخت در ربات تلگرام
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('store')}
            className="glass-btn-secondary flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold whitespace-nowrap"
          >
            <span>همه بسته‌های فروشگاه</span>
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {featuredCourses.map((course) => {
            const isOwned = enrolledCourseIds.includes(course.id);
            return (
              <article
                key={course.id}
                className="glass-card flex flex-col overflow-hidden rounded-2xl"
              >
                <button
                  type="button"
                  onClick={() => onNavigate('course-detail', course.id)}
                  className="group relative aspect-[4/3] w-full overflow-hidden text-right"
                >
                  <img
                    src={course.coverImage}
                    alt={course.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#040b18]/90 via-transparent to-transparent"
                    aria-hidden="true"
                  />
                </button>

                <div className="flex flex-1 flex-col justify-between space-y-4 p-5">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-cyan-300">
                      <span>{getCategoryLabel(course.category)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-300">{course.level}</span>
                    </div>
                    <h3 className="text-base leading-snug font-bold text-white">
                      <button
                        type="button"
                        onClick={() => onNavigate('course-detail', course.id)}
                        className="text-right hover:text-cyan-300 transition-colors"
                      >
                        {course.title}
                      </button>
                    </h3>
                    <p className="line-clamp-2 text-xs leading-relaxed text-slate-300">
                      {course.subtitle}
                    </p>
                  </div>

                  <div className="space-y-3 border-t border-white/10 pt-3">
                    <div className="flex items-baseline justify-between tabular-nums">
                      <div>
                        <div className="text-sm font-bold text-white">
                          {formatToman(course.finalPriceToman)}
                        </div>
                        {course.discountPercent > 0 && (
                          <div className="text-xs text-slate-400 line-through">
                            {formatToman(course.priceToman)}
                          </div>
                        )}
                      </div>
                      <div className="text-xs font-semibold text-cyan-300">
                        {course.priceStars} XTR
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onNavigate('course-detail', course.id)}
                        className="glass-btn-secondary flex-1 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap"
                      >
                        جزئیات دوره
                      </button>
                      {isOwned ? (
                        <button
                          type="button"
                          onClick={() => onNavigate('student')}
                          className="glass-btn-primary flex-1 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap"
                        >
                          ورود به کلاس
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onAddToCart(course)}
                          className="glass-btn-primary flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap"
                          aria-label={`افزودن ${course.title} به سبد خرید`}
                        >
                          <ShoppingCart className="h-3.5 w-3.5" />
                          <span>خرید</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3 Core Learning Pillars */}
      <section className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6">
        <div>
          <h2 className="text-2xl font-bold text-white">بخش‌های تخصصی آموزش رایگان و پایه</h2>
          <p className="mt-1 text-sm text-slate-300">
            پیش از ثبت‌نام در بسته‌های جامع، با بخش‌های تعاملی آکادمی آشنا شوید
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="glass-card flex flex-col justify-between space-y-5 rounded-2xl p-6">
            <div className="space-y-3">
              <Pill className="h-7 w-7 text-cyan-300" />
              <h3 className="text-lg font-bold text-white">بانک جامع داروشناسی</h3>
              <p className="text-sm leading-relaxed text-slate-300">
                مرور گروه‌های دارویی، نام‌های ژنریک و تجاری، اشکال دارویی، کاربردهای درمانی و نکات
                حیاتی تحویل دارو.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('pharmacology')}
              className="glass-btn-secondary flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
            >
              <span>ورود به آموزش داروشناسی</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="glass-card flex flex-col justify-between space-y-5 rounded-2xl p-6">
            <div className="space-y-3">
              <FileSpreadsheet className="h-7 w-7 text-cyan-300" />
              <h3 className="text-lg font-bold text-white">کارگاه تعاملی نسخه‌خوانی</h3>
              <p className="text-sm leading-relaxed text-slate-300">
                جدول کامل اختصارات پزشکی به همراه نسخه‌های نمونه و تمرین چهارگزینه‌ای تشخیص دارو
                و زمان مصرف.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('prescriptions')}
              className="glass-btn-secondary flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
            >
              <span>شروع تمرین نسخه‌خوانی</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="glass-card flex flex-col justify-between space-y-5 rounded-2xl p-6">
            <div className="space-y-3">
              <ClipboardCheck className="h-7 w-7 text-cyan-300" />
              <h3 className="text-lg font-bold text-white">مهارت‌های عملی تکنسین داروخانه</h3>
              <p className="text-sm leading-relaxed text-slate-300">
                پروتکل‌های پنج‌گانه تحویل ایمن، انبارداری FEFO، زنجیره سرد ۲ تا ۸ درجه و مهارت‌های
                ارتباط با بیمار.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('technician')}
              className="glass-btn-secondary flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
            >
              <span>مشاهده سرفصل‌های تکنسین</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Telegram Bot Purchase Workflow */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="glass-surface rounded-3xl p-7 sm:p-10">
          <div className="flex flex-col justify-between gap-6 border-b border-white/10 pb-6 md:flex-row md:items-center">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-white">
                فرایند امن خرید و فعال‌سازی با ربات تلگرام @{botUsername}
              </h2>
              <p className="text-sm text-slate-300">
                پرداخت سریع با واحد Telegram Stars (XTR) و تأیید خودکار در سرور بدون امکان فعال‌سازی
                مکرر
              </p>
            </div>
            <a
              href={`https://t.me/${botUsername}`}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-btn-primary inline-flex shrink-0 items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold whitespace-nowrap"
            >
              <Send className="h-4 w-4" />
              <span>باز کردن ربات @{botUsername}</span>
            </a>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-cyan-300">۰۱. انتخاب بسته</div>
              <div className="text-sm font-bold text-white">ثبت سفارش در سایت</div>
              <p className="text-xs leading-relaxed text-slate-300">
                بسته آموزشی را انتخاب کرده و لینک اختصاصی سفارش را دریافت کنید.
              </p>
            </div>
            <div className="space-y-2">
              <div className="text-xs font-semibold text-cyan-300">۰۲. هدایت با Deep Link</div>
              <div className="text-sm font-bold text-white">نمایش فاکتور در ربات</div>
              <p className="text-xs leading-relaxed text-slate-300">
                ربات مشخصات بسته، کد سفارش و مبلغ Telegram Stars را نمایش می‌دهد.
              </p>
            </div>
            <div className="space-y-2">
              <div className="text-xs font-semibold text-cyan-300">۰۳. تأیید سمت سرور</div>
              <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                <ShieldCheck className="h-4 w-4 text-cyan-300" />
                <span>اعتبارسنجی تراکنش</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                سرور آکادمی Pre-Checkout و Successful Payment را مستقیماً بررسی می‌کند.
              </p>
            </div>
            <div className="space-y-2">
              <div className="text-xs font-semibold text-cyan-300">۰۴. دسترسی آنی</div>
              <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                <BookOpen className="h-4 w-4 text-cyan-300" />
                <span>فعال‌سازی پنل دانشجو</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                ویدئوها، جزوات PDF و آزمون‌های دوره بلافاصله در حساب شما باز می‌شوند.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
