import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { LogOut, Menu, ShoppingBag, X } from 'lucide-react';
import { AcademyLogo } from './components/AcademyLogo.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { OfflineIndicator } from './components/OfflineIndicator.tsx';
import { PWAInstallButton } from './components/PWAInstallButton.tsx';
import { apiFetch, setInMemoryAuthToken } from './lib/api.ts';
import { auth, logOutFirebase } from './lib/firebase.ts';
import { AboutContactPage } from './pages/AboutContactPage.tsx';
import { AdminPanel } from './pages/AdminPanel.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { PharmacologyPage } from './pages/PharmacologyPage.tsx';
import { PrescriptionPage } from './pages/PrescriptionPage.tsx';
import { CourseDetailPage, StorePage } from './pages/StoreAndCourseDetail.tsx';
import { StudentPanel } from './pages/StudentPanel.tsx';
import { TechnicianPage } from './pages/TechnicianPage.tsx';
import type {
  AcademyBootstrapData,
  CourseItem,
  PageRoute,
  UserProfile,
} from './types/academy.ts';

export default function App() {
  const [page, setPage] = useState<PageRoute>('home');
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [bootstrap, setBootstrap] = useState<AcademyBootstrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<number[]>([]);
  const [cart, setCart] = useState<CourseItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 4000);
  };

  const fetchBootstrap = useCallback(async () => {
    try {
      const data = await apiFetch<AcademyBootstrapData>('/api/academy/bootstrap');
      setBootstrap(data);
      if (data.enrolledCourseIds) {
        setEnrolledCourseIds(data.enrolledCourseIds);
      }
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'خطا در اتصال به سرور');
    } finally {
      setLoading(false);
    }
  }, []);

  const syncMe = useCallback(async () => {
    try {
      const res = await apiFetch<{ user: UserProfile; enrolledCourseIds: number[] }>(
        '/api/auth/me',
        {},
        true,
      );
      setUser(res.user);
      setEnrolledCourseIds(res.enrolledCourseIds);
    } catch {
      // Not signed in
    }
  }, []);

  useEffect(() => {
    void fetchBootstrap();
  }, [fetchBootstrap]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        void syncMe();
      }
    });
    return () => unsub();
  }, [syncMe]);

  const navigate = (nextPage: PageRoute, courseId?: number) => {
    if (courseId) setSelectedCourseId(courseId);
    setPage(nextPage);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (course: CourseItem) => {
    if (enrolledCourseIds.includes(course.id)) {
      showToast('این دوره قبلاً در پنل دانشجویی شما فعال شده است.');
      return;
    }
    if (cart.some((c) => c.id === course.id)) {
      setCartOpen(true);
      return;
    }
    setCart((prev) => [...prev, course]);
    setCartOpen(true);
  };

  const handleLogout = async () => {
    setInMemoryAuthToken(null);
    try {
      await logOutFirebase();
    } catch {
      // Ignore if signed in via password session
    }
    setUser(null);
    setEnrolledCourseIds([]);
    navigate('home');
    showToast('با موفقیت از حساب کاربری خارج شدید.');
  };

  const academyNameFa =
    bootstrap?.settings['academy_name_fa'] || 'آکادمی آموزش تکنسین داروخانه';
  const botUsername = bootstrap?.settings['telegram_bot_username'] || 'Packigmedicalbot';
  const logoAccent = bootstrap?.settings['logo_accent_color'] || '#22d3ee';

  const primaryHeaderAction = () => {
    if (!user) {
      return (
        <button
          type="button"
          onClick={() => navigate('auth')}
          className="glass-btn-primary rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0"
        >
          ورود / ثبت‌نام
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={() => navigate(user.role === 'admin' && page !== 'admin' ? 'admin' : 'student')}
        className="glass-btn-primary rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0"
      >
        {user.role === 'admin' && page !== 'admin' ? 'پنل مدیریت' : 'پنل دانشجو'}
      </button>
    );
  };

  return (
    <div className="flex min-h-screen flex-col text-slate-100">
      {/* Glassmorphism 3-Zone Top Bar */}
      <header className="glass-surface-strong sticky top-0 z-40 border-b border-white/15">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          {/* Zone 1: Brand Logo + Single-line Wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex shrink-0 items-center gap-3 text-right"
          >
            <AcademyLogo size={38} accentColor={logoAccent} />
            <span className="text-sm font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 sm:text-base">
              {academyNameFa}
            </span>
          </button>

          {/* Zone 2: 5 Concise Single-Line Nav Links */}
          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-200 lg:flex">
            {[
              { id: 'home', label: 'صفحه اصلی' },
              { id: 'pharmacology', label: 'داروشناسی' },
              { id: 'prescriptions', label: 'نسخه‌خوانی' },
              { id: 'technician', label: 'مهارت تکنسین' },
              { id: 'store', label: 'فروشگاه' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id as PageRoute)}
                className={`whitespace-nowrap shrink-0 border-b-2 pb-0.5 transition-colors ${
                  page === item.id
                    ? 'border-cyan-300 text-cyan-300'
                    : 'border-transparent text-slate-200 hover:border-white/30 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 Primary Action (+ Mobile Menu Toggle on small screens) */}
          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden lg:block">{primaryHeaderAction()}</div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="glass-btn-secondary flex h-10 w-10 items-center justify-center rounded-xl lg:hidden"
              aria-label="منوی موبایل"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Glass Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="glass-surface-strong border-t border-white/15 px-4 py-4 lg:hidden">
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'home', label: 'صفحه اصلی' },
                { id: 'pharmacology', label: 'داروشناسی' },
                { id: 'prescriptions', label: 'نسخه‌خوانی' },
                { id: 'technician', label: 'مهارت تکنسین' },
                { id: 'store', label: 'فروشگاه دوره‌ها' },
                { id: 'about', label: 'درباره و تماس' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id as PageRoute)}
                  className={`rounded-xl px-3 py-2.5 text-right text-xs font-semibold ${
                    page === item.id ? 'glass-btn-primary' : 'glass-btn-secondary'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setCartOpen(true);
                }}
                className="glass-btn-secondary rounded-xl px-3 py-2.5 text-right text-xs font-semibold"
              >
                سبد خرید ({cart.length})
              </button>
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => navigate('student')}
                    className="glass-btn-primary rounded-xl px-3 py-2.5 text-right text-xs font-bold"
                  >
                    پنل دانشجو
                  </button>
                  {user.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => navigate('admin')}
                      className="glass-btn-secondary rounded-xl px-3 py-2.5 text-right text-xs font-semibold text-cyan-300"
                    >
                      پنل مدیریت
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="glass-btn-secondary rounded-xl px-3 py-2.5 text-right text-xs font-semibold text-rose-300"
                  >
                    خروج
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('auth')}
                  className="glass-btn-primary rounded-xl px-3 py-2.5 text-right text-xs font-bold"
                >
                  ورود / ثبت‌نام
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Contextual Workspace Utility Bar (Cart, Student/Admin Switcher, About) */}
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
          <button
            type="button"
            onClick={() => navigate('about')}
            className="hover:text-cyan-300 transition-colors"
          >
            درباره ما و تماس با پشتیبانی
          </button>
          {user && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => navigate('student')}
                className={page === 'student' ? 'font-bold text-cyan-300' : 'hover:text-white'}
              >
                پنل دانشجو
              </button>
              {user.role === 'admin' && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => navigate('admin')}
                    className={page === 'admin' ? 'font-bold text-cyan-300' : 'hover:text-white'}
                  >
                    پنل مدیریت سایت
                  </button>
                </>
              )}
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="glass-btn-secondary flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold tabular-nums"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-cyan-300" />
            <span>سبد خرید ({cart.length})</span>
          </button>
          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="glass-btn-secondary flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs text-slate-300 hover:text-rose-200"
              aria-label="خروج از حساب"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          )}
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 left-5 z-50 max-w-sm">
          <div className="glass-surface-strong rounded-2xl border-cyan-400/40 px-4 py-3 text-xs font-medium text-cyan-100 shadow-2xl">
            {toast}
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <main className="flex-1">
        {loading && !bootstrap ? (
          <div className="mx-auto max-w-7xl space-y-6 px-4 py-12 sm:px-6">
            <div className="glass-surface h-72 animate-pulse rounded-3xl" />
            <div className="grid gap-6 md:grid-cols-4">
              <div className="glass-surface h-32 animate-pulse rounded-2xl" />
              <div className="glass-surface h-32 animate-pulse rounded-2xl" />
              <div className="glass-surface h-32 animate-pulse rounded-2xl" />
              <div className="glass-surface h-32 animate-pulse rounded-2xl" />
            </div>
          </div>
        ) : loadError ? (
          <div className="mx-auto max-w-xl px-4 py-16 text-center">
            <div className="glass-surface space-y-4 rounded-3xl p-8">
              <p className="text-sm text-rose-200">{loadError}</p>
              <button
                type="button"
                onClick={fetchBootstrap}
                className="glass-btn-primary rounded-xl px-5 py-2.5 text-xs font-bold"
              >
                تلاش مجدد
              </button>
            </div>
          </div>
        ) : (
          bootstrap && (
            <>
              {page === 'home' && (
                <HomePage
                  data={bootstrap}
                  onNavigate={navigate}
                  onAddToCart={handleAddToCart}
                  enrolledCourseIds={enrolledCourseIds}
                />
              )}
              {page === 'pharmacology' && <PharmacologyPage drugs={bootstrap.drugs} />}
              {page === 'prescriptions' && (
                <PrescriptionPage prescriptions={bootstrap.prescriptions} />
              )}
              {page === 'technician' && (
                <TechnicianPage
                  modules={bootstrap.technicianModules}
                  onGoToStore={() => navigate('store')}
                />
              )}
              {page === 'store' && (
                <StorePage
                  courses={bootstrap.courses}
                  enrolledCourseIds={enrolledCourseIds}
                  onOpenCourse={(id) => navigate('course-detail', id)}
                  onAddToCart={handleAddToCart}
                  onNavigate={navigate}
                />
              )}
              {page === 'course-detail' && selectedCourseId && (
                <CourseDetailPage
                  courseId={selectedCourseId}
                  user={user}
                  botUsername={botUsername}
                  onBackToStore={() => navigate('store')}
                  onAddToCart={handleAddToCart}
                  onRequireAuth={() => navigate('auth')}
                  onNavigateStudent={() => navigate('student')}
                />
              )}
              {page === 'about' && (
                <AboutContactPage settings={bootstrap.settings} user={user} />
              )}
              {page === 'auth' && (
                <AuthPage
                  onAuthComplete={async (authedUser) => {
                    setUser(authedUser);
                    await syncMe();
                    await fetchBootstrap();
                    navigate(authedUser.role === 'admin' ? 'admin' : 'student');
                    showToast(`خوش آمدید ${authedUser.fullName}`);
                  }}
                />
              )}
              {page === 'student' &&
                (user ? (
                  <StudentPanel
                    user={user}
                    onUserUpdated={(u) => setUser(u)}
                    onGoToStore={() => navigate('store')}
                  />
                ) : (
                  <AuthPage
                    onAuthComplete={async (authedUser) => {
                      setUser(authedUser);
                      await syncMe();
                      navigate('student');
                    }}
                  />
                ))}
              {page === 'admin' &&
                (user?.role === 'admin' ? (
                  <AdminPanel onDataMutated={fetchBootstrap} />
                ) : (
                  <div className="mx-auto max-w-xl px-4 py-16 text-center">
                    <div className="glass-surface space-y-4 rounded-3xl p-8">
                      <h2 className="text-lg font-bold text-white">دسترسی محدود به مدیران</h2>
                      <p className="text-xs text-slate-300">
                        برای مشاهده پنل مدیریت باید با حساب مدیر وارد شوید.
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate('auth')}
                        className="glass-btn-primary rounded-xl px-5 py-2.5 text-xs font-bold"
                      >
                        ورود به حساب
                      </button>
                    </div>
                  </div>
                ))}
            </>
          )
        )}
      </main>

      {/* Glassmorphism Footer */}
      <footer className="glass-surface-strong mt-16 border-t border-white/15">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="grid gap-8 md:grid-cols-3">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <AcademyLogo size={36} accentColor={logoAccent} />
                <div>
                  <div className="text-sm font-bold text-white">{academyNameFa}</div>
                  <div className="text-[11px] text-cyan-300">
                    {bootstrap?.settings['academy_name_en'] ||
                      'PHARMACY TECHNICIAN EDUCATION ACADEMY'}
                  </div>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                آموزش استاندارد داروشناسی، نسخه‌خوانی بالینی و مهارت‌های عملی تکنسین داروخانه با
                ارائه گواهی معتبر و پشتیبانی ربات تلگرام.
              </p>
            </div>

            <div className="space-y-2 text-xs">
              <div className="font-bold text-white">دسترسی سریع صفحات</div>
              <div className="grid grid-cols-2 gap-2 text-slate-300">
                <button type="button" onClick={() => navigate('home')} className="text-right hover:text-cyan-300">
                  صفحه اصلی
                </button>
                <button type="button" onClick={() => navigate('pharmacology')} className="text-right hover:text-cyan-300">
                  آموزش داروشناسی
                </button>
                <button type="button" onClick={() => navigate('prescriptions')} className="text-right hover:text-cyan-300">
                  آموزش نسخه‌خوانی
                </button>
                <button type="button" onClick={() => navigate('technician')} className="text-right hover:text-cyan-300">
                  آموزش تکنسین داروخانه
                </button>
                <button type="button" onClick={() => navigate('store')} className="text-right hover:text-cyan-300">
                  فروشگاه دوره‌ها
                </button>
                <button type="button" onClick={() => navigate('about')} className="text-right hover:text-cyan-300">
                  درباره ما و تماس
                </button>
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-300">
              <div className="font-bold text-white">ارتباط و پرداخت تلگرامی</div>
              <div>ربات فروش رسمی: @{botUsername}</div>
              <div>ایمیل: {bootstrap?.settings['support_email'] || 'info@pharmacy-academy.ir'}</div>
              <a
                href={`https://t.me/${botUsername}`}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-btn-secondary mt-2 inline-block rounded-xl px-4 py-2 text-xs font-semibold text-cyan-300"
              >
                ورود به ربات تلگرام
              </a>
            </div>
          </div>

          <div className="mt-8 border-t border-white/10 pt-5 text-center text-xs text-slate-400">
            © {new Date().getFullYear()} {academyNameFa} — تمامی حقوق محفوظ است.
          </div>
        </div>
      </footer>

      {/* Slide-over Glass Cart & Telegram Checkout Drawer */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onRemoveItem={(id) => setCart((prev) => prev.filter((c) => c.id !== id))}
        onClearCart={() => setCart([])}
        user={user}
        enrolledCourseIds={enrolledCourseIds}
        botUsername={botUsername}
        onRequireAuth={() => navigate('auth')}
        onOrderPaidSuccess={async () => {
          await syncMe();
          await fetchBootstrap();
          showToast('پرداخت تأیید شد و دوره در پنل دانشجو فعال گردید!');
        }}
      />
      <OfflineIndicator />
    </div>
  );
}
