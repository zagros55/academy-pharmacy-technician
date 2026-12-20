import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Send,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { apiFetch, formatToman } from '../lib/api.ts';
import type { CourseItem, OrderRecord, UserProfile } from '../types/academy.ts';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CourseItem[];
  onRemoveItem: (courseId: number) => void;
  onClearCart: () => void;
  user: UserProfile | null;
  enrolledCourseIds: number[];
  botUsername: string;
  onRequireAuth: () => void;
  onOrderPaidSuccess: () => Promise<void>;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  items,
  onRemoveItem,
  onClearCart,
  user,
  enrolledCourseIds,
  botUsername,
  onRequireAuth,
  onOrderPaidSuccess,
}) => {
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeOrder, setActiveOrder] = useState<{
    order: OrderRecord;
    telegramDeepLink: string;
  } | null>(null);

  if (!open) return null;

  const totalToman = items.reduce((s, c) => s + c.finalPriceToman, 0);
  const totalStars = items.reduce((s, c) => s + c.priceStars, 0);

  const handleCheckoutViaBot = async () => {
    setErrorMsg(null);
    if (!user) {
      onClose();
      onRequireAuth();
      return;
    }

    const duplicate = items.find((c) => enrolledCourseIds.includes(c.id));
    if (duplicate) {
      setErrorMsg(`شما قبلاً دوره «${duplicate.title}» را خریداری کرده‌اید. ابتدا آن را از سبد حذف کنید.`);
      return;
    }

    setCreatingOrder(true);
    try {
      const res = await apiFetch<{
        order: OrderRecord;
        telegramDeepLink: string;
      }>(
        '/api/orders',
        {
          method: 'POST',
          body: JSON.stringify({ courseIds: items.map((i) => i.id) }),
        },
        true,
      );
      setActiveOrder(res);
      onClearCart();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در ایجاد سفارش');
    } finally {
      setCreatingOrder(false);
    }
  };

  const handleVerifyStatus = async () => {
    if (!activeOrder) return;
    setCheckingStatus(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch<{ order: OrderRecord; telegramDeepLink: string }>(
        `/api/orders/${encodeURIComponent(activeOrder.order.orderCode)}/status`,
        {},
        true,
      );
      setActiveOrder({ order: res.order, telegramDeepLink: res.telegramDeepLink });
      if (res.order.status === 'paid') {
        await onOrderPaidSuccess();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در بررسی وضعیت پرداخت');
    } finally {
      setCheckingStatus(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-md">
      <div className="glass-surface-strong flex h-full w-full max-w-md flex-col justify-between p-6 text-slate-100">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-cyan-300" />
            <h2 className="text-lg font-bold">سبد خرید و پرداخت تلگرام</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="glass-btn-secondary flex h-10 w-10 items-center justify-center rounded-xl"
            aria-label="بستن سبد خرید"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="my-5 flex-1 space-y-4 overflow-y-auto pl-1">
          {errorMsg && (
            <div className="rounded-xl border border-rose-400/35 bg-rose-500/15 p-3 text-sm text-rose-100">
              {errorMsg}
            </div>
          )}

          {activeOrder ? (
            <div className="glass-card space-y-4 rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-300">کد سفارش ثبت‌شده</span>
                <span className="font-mono text-sm font-semibold text-cyan-300 tabular-nums">
                  {activeOrder.order.orderCode}
                </span>
              </div>

              <div className="space-y-1.5 border-y border-white/10 py-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-300">مبلغ معادل</span>
                  <span className="font-semibold tabular-nums">
                    {formatToman(activeOrder.order.totalToman)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">مبلغ Telegram Stars</span>
                  <span className="font-semibold text-cyan-300 tabular-nums">
                    {activeOrder.order.totalStars} XTR
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">وضعیت فعلی سرور</span>
                  <span
                    className={
                      activeOrder.order.status === 'paid'
                        ? 'font-semibold text-emerald-300'
                        : 'font-semibold text-amber-300'
                    }
                  >
                    {activeOrder.order.status === 'paid'
                      ? 'پرداخت تأیید و فعال شده'
                      : 'در انتظار پرداخت در ربات تلگرام'}
                  </span>
                </div>
              </div>

              {activeOrder.order.status === 'paid' ? (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 p-3 text-sm text-emerald-100">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
                  <span>پرداخت شما از طریق سرور تلگرام تأیید شد و دسترسی در پنل دانشجو فعال است.</span>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs leading-relaxed text-slate-300">
                    برای پرداخت با واحد Telegram Stars (XTR)، وارد ربات رسمی آکادمی{' '}
                    <span className="font-mono text-cyan-300">@{botUsername}</span> شوید. دسترسی فقط پس از
                    تأیید تراکنش توسط سرور فعال می‌شود.
                  </p>
                  <a
                    href={activeOrder.telegramDeepLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass-btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold"
                  >
                    <Send className="h-4 w-4" />
                    <span>ادامه و پرداخت در ربات @{botUsername}</span>
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={handleVerifyStatus}
                    disabled={checkingStatus}
                    className="glass-btn-secondary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium"
                  >
                    <RefreshCw className={`h-4 w-4 ${checkingStatus ? 'animate-spin' : ''}`} />
                    <span>{checkingStatus ? 'در حال استعلام از سرور...' : 'بررسی وضعیت پرداخت در سرور'}</span>
                  </button>
                </div>
              )}
            </div>
          ) : items.length === 0 ? (
            <div className="glass-card rounded-2xl p-8 text-center">
              <ShoppingBag className="mx-auto mb-3 h-10 w-10 text-cyan-300/70" />
              <p className="text-sm font-medium text-slate-200">سبد خرید شما در حال حاضر خالی است.</p>
              <p className="mt-1 text-xs text-slate-400">
                از فروشگاه بسته‌های آموزشی، دوره مورد نظر خود را اضافه کنید.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="glass-card flex items-center justify-between gap-3 rounded-2xl p-3.5"
              >
                <img
                  src={item.coverImage}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="h-16 w-20 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold text-white">{item.title}</h3>
                  <div className="mt-1 flex items-center gap-2 text-xs text-cyan-300 tabular-nums">
                    <span>{formatToman(item.finalPriceToman)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.priceStars} XTR</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveItem(item.id)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:border-rose-400/40 hover:text-rose-300"
                  aria-label={`حذف ${item.title}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {!activeOrder && items.length > 0 && (
          <div className="space-y-3 border-t border-white/10 pt-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-300">جمع کل پرداختی</span>
              <div className="text-left tabular-nums">
                <div className="font-bold text-white">{formatToman(totalToman)}</div>
                <div className="text-xs text-cyan-300">معادل {totalStars} Telegram Stars (XTR)</div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCheckoutViaBot}
              disabled={creatingOrder}
              className="glass-btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold whitespace-nowrap"
            >
              <Send className="h-4 w-4" />
              <span>
                {creatingOrder
                  ? 'در حال ثبت سفارش...'
                  : `ثبت سفارش و پرداخت در ربات @${botUsername}`}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
