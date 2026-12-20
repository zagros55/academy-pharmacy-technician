import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="glass-btn-secondary flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-cyan-200 whitespace-nowrap shrink-0"
        title="نصب اپلیکیشن سبک بدون نیاز به گوگل پلی"
      >
        {isInstallable ? (
          <Download className="h-3.5 w-3.5 text-cyan-300" />
        ) : (
          <Smartphone className="h-3.5 w-3.5 text-cyan-300" />
        )}
        <span>نصب اپلیکیشن</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
        >
          <div className="glass-surface-strong w-full max-w-md space-y-4 rounded-3xl p-6 text-slate-100">
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h2 id="pwa-install-title" className="text-base font-bold text-white">
                  نصب مستقیم روی موبایل (بدون گوگل پلی)
                </h2>
                <p className="mt-1 text-xs text-cyan-300">
                  سبک، کم‌حجم و سازگار با تمام گوشی‌های اندروید و آیفون
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="glass-btn-secondary flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                aria-label="بستن راهنمای نصب"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-xs leading-relaxed text-slate-200">
                <li>۱. در مرورگر Safari، دکمه اشتراک‌گذاری (Share) را لمس کنید.</li>
                <li>۲. گزینه Add to Home Screen (افزودن به صفحه اصلی) را انتخاب کنید.</li>
                <li>۳. روی Add بزنید تا آیکون آکادمی روی گوشی شما نصب شود.</li>
              </ol>
            ) : (
              <div className="space-y-3 text-xs leading-relaxed text-slate-200">
                <div>
                  <div className="font-bold text-white">روش سریع در اندروید (حتی نسخه‌های قدیمی):</div>
                  <ol className="mt-1.5 space-y-1.5 text-slate-300">
                    <li>۱. منوی سه‌نقطه مرورگر (Chrome / Firefox / مرورگر گوشی) را باز کنید.</li>
                    <li>۲. گزینه «نصب برنامه» یا «Add to Home screen» را بزنید.</li>
                    <li>۳. آیکون آکادمی دارو بدون نیاز به گوگل پلی و با حجم ناچیز نصب می‌شود.</li>
                  </ol>
                </div>
                <div className="border-t border-white/10 pt-3 text-slate-300">
                  <div className="font-bold text-cyan-300">نسخه نصبی مستقل Android (APK):</div>
                  <p className="mt-1">
                    سورس کامل اپلیکیشن فوق‌سبک اندروید (سازگار با اندروید ۵ به بالا و بدون نیاز به
                    Google Play Services) داخل پوشه <span className="font-mono text-cyan-200">android-app</span>{' '}
                    در فایل ZIP سورس و مخزن GitHub قرار داده شده است.
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="glass-btn-primary w-full rounded-xl px-4 py-2.5 text-xs font-bold"
            >
              متوجه شدم
            </button>
          </div>
        </div>
      )}
    </>
  );
};
