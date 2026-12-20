import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { courses, enrollments, orderItems, orders, users } from '../db/schema.ts';
import { logAudit } from './security.ts';

export const DEFAULT_BOT_USERNAME = 'Packigmedicalbot';

export function getTelegramBotToken(): string {
  return (process.env['TELEGRAM_BOT_TOKEN'] || '').trim();
}

export function getTelegramBotUsername(): string {
  return (process.env['TELEGRAM_BOT_USERNAME'] || DEFAULT_BOT_USERNAME).replace(/^@/, '').trim();
}

export function getTelegramWebhookSecret(): string {
  return (process.env['TELEGRAM_WEBHOOK_SECRET'] || '').trim();
}

export interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    from?: {
      id: number;
      is_bot: boolean;
      first_name: string;
      last_name?: string;
      username?: string;
    };
    chat: {
      id: number;
      type: string;
    };
    text?: string;
    successful_payment?: {
      currency: string;
      total_amount: number;
      invoice_payload: string;
      telegram_payment_charge_id: string;
      provider_payment_charge_id: string;
    };
  };
  pre_checkout_query?: {
    id: string;
    from: {
      id: number;
      username?: string;
      first_name: string;
    };
    currency: string;
    total_amount: number;
    invoice_payload: string;
  };
  callback_query?: {
    id: string;
    from: {
      id: number;
      username?: string;
      first_name: string;
    };
    message?: {
      chat: { id: number };
      message_id: number;
    };
    data?: string;
  };
}

export async function callTelegramApi<T = unknown>(
  method: string,
  payload: Record<string, unknown>,
): Promise<{ ok: boolean; result?: T; description?: string }> {
  const token = getTelegramBotToken();
  if (!token) {
    return {
      ok: false,
      description: 'TELEGRAM_BOT_TOKEN is not configured in environment variables.',
    };
  }

  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await response.json()) as { ok: boolean; result?: T; description?: string };
  return data;
}

export async function verifyAndActivateOrderPayment(params: {
  orderCode: string;
  telegramChargeId: string;
  telegramUserId: string;
  totalStarsPaid: number;
  currency: string;
}): Promise<{ activated: boolean; alreadyPaid: boolean; orderId?: number; reason?: string }> {
  if (params.currency !== 'XTR') {
    await logAudit(null, 'telegram_payment_rejected', `Invalid currency ${params.currency} for ${params.orderCode}`);
    return { activated: false, alreadyPaid: false, reason: 'واحد ارز پرداخت معتبر نیست.' };
  }

  return await db.transaction(async (tx) => {
    const existingCharge = await tx
      .select()
      .from(orders)
      .where(eq(orders.telegramChargeId, params.telegramChargeId))
      .limit(1);

    if (existingCharge[0]) {
      return { activated: false, alreadyPaid: true, orderId: existingCharge[0].id };
    }

    const foundOrders = await tx
      .select()
      .from(orders)
      .where(eq(orders.orderCode, params.orderCode))
      .limit(1);

    const order = foundOrders[0];
    if (!order) {
      return { activated: false, alreadyPaid: false, reason: 'سفارش یافت نشد.' };
    }

    if (order.status === 'paid') {
      return { activated: false, alreadyPaid: true, orderId: order.id };
    }

    if (params.totalStarsPaid < order.totalStars) {
      await tx
        .update(orders)
        .set({ status: 'failed', errorReason: 'Amount mismatch' })
        .where(eq(orders.id, order.id));
      return { activated: false, alreadyPaid: false, reason: 'مبلغ پرداختی با مبلغ سفارش مطابقت ندارد.' };
    }

    const items = await tx
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));

    await tx
      .update(orders)
      .set({
        status: 'paid',
        telegramChargeId: params.telegramChargeId,
        telegramUserId: params.telegramUserId,
        paidAt: new Date(),
        errorReason: null,
      })
      .where(eq(orders.id, order.id));

    for (const item of items) {
      await tx
        .insert(enrollments)
        .values({
          userId: order.userId,
          courseId: item.courseId,
          orderId: order.id,
        })
        .onConflictDoNothing({
          target: [enrollments.userId, enrollments.courseId],
        });
    }

    await tx
      .update(users)
      .set({ telegramChatId: params.telegramUserId })
      .where(eq(users.id, order.userId));

    return { activated: true, alreadyPaid: false, orderId: order.id };
  });
}

async function sendOrderInvoiceToChat(chatId: number, orderCode: string, telegramUserId: string) {
  const foundOrders = await db
    .select()
    .from(orders)
    .where(eq(orders.orderCode, orderCode))
    .limit(1);

  const order = foundOrders[0];
  if (!order) {
    await callTelegramApi('sendMessage', {
      chat_id: chatId,
      text: 'سفارش مورد نظر یافت نشد. لطفاً دوباره از سایت آکادمی اقدام به ثبت سفارش کنید.',
    });
    return;
  }

  if (order.status === 'paid') {
    await callTelegramApi('sendMessage', {
      chat_id: chatId,
      text: `سفارش ${order.orderCode} قبلاً پرداخت و در پنل دانشجویی شما فعال شده است.`,
    });
    return;
  }

  const items = await db
    .select({
      courseId: orderItems.courseId,
      title: courses.title,
      priceToman: orderItems.priceToman,
      priceStars: orderItems.priceStars,
    })
    .from(orderItems)
    .innerJoin(courses, eq(orderItems.courseId, courses.id))
    .where(eq(orderItems.orderId, order.id));

  const courseIds = items.map((i) => i.courseId);
  const existingEnrollments =
    courseIds.length > 0
      ? await db
          .select()
          .from(enrollments)
          .where(and(eq(enrollments.userId, order.userId), inArray(enrollments.courseId, courseIds)))
      : [];

  if (existingEnrollments.length === courseIds.length && courseIds.length > 0) {
    await callTelegramApi('sendMessage', {
      chat_id: chatId,
      text: 'شما هم‌اکنون به تمامی دوره‌های این سفارش دسترسی فعال دارید و نیازی به پرداخت مجدد نیست.',
    });
    return;
  }

  const courseTitles = items.map((i) => `• ${i.title}`).join('\n');
  const appUrl = (process.env['APP_URL'] || '').replace(/\/$/, '');

  await callTelegramApi('sendMessage', {
    chat_id: chatId,
    text:
      `🏥 آکادمی آموزش تکنسین داروخانه\n\n` +
      `🧾 کد سفارش: ${order.orderCode}\n` +
      `📚 بسته‌های انتخابی:\n${courseTitles}\n\n` +
      `💳 مبلغ ریالی معادل: ${order.totalToman.toLocaleString('fa-IR')} تومان\n` +
      `⭐️ مبلغ پرداخت با Telegram Stars: ${order.totalStars} XTR\n\n` +
      `پس از تکمیل پرداخت از طریق فاکتور زیر، دسترسی دوره‌ها به‌صورت خودکار در پنل دانشجویی شما فعال می‌شود.`,
  });

  // Telegram Stars (XTR) invoice requires provider_token: "" and currency: "XTR"
  const invoiceRes = await callTelegramApi('sendInvoice', {
    chat_id: chatId,
    title: items.length === 1 ? items[0]!.title.slice(0, 32) : `بسته آموزشی (${order.orderCode})`,
    description: `فعال‌سازی خودکار سفارش ${order.orderCode} در پنل دانشجوی آکادمی تکنسین داروخانه`,
    payload: JSON.stringify({ orderCode: order.orderCode, userId: order.userId, telegramUserId }),
    provider_token: '',
    currency: 'XTR',
    prices: [
      {
        label: `سفارش ${order.orderCode}`,
        amount: order.totalStars,
      },
    ],
    reply_markup: appUrl
      ? {
          inline_keyboard: [
            [{ text: '💳 پرداخت با Telegram Stars', pay: true }],
            [{ text: '🌐 بازگشت به پنل دانشجو', url: appUrl }],
          ],
        }
      : undefined,
  });

  if (!invoiceRes.ok) {
    await logAudit(order.userId, 'telegram_invoice_error', invoiceRes.description || 'sendInvoice failed');
    await callTelegramApi('sendMessage', {
      chat_id: chatId,
      text: 'خطا در صدور فاکتور پرداخت تلگرام. لطفاً دقایقی دیگر مجدداً تلاش کنید یا با پشتیبانی تماس بگیرید.',
    });
  }
}

export async function handleTelegramUpdate(update: TelegramUpdate): Promise<void> {
  // 1. Pre-checkout query validation
  if (update.pre_checkout_query) {
    const pcq = update.pre_checkout_query;
    try {
      const payload = JSON.parse(pcq.invoice_payload) as { orderCode?: string };
      if (!payload.orderCode) {
        await callTelegramApi('answerPreCheckoutQuery', {
          pre_checkout_query_id: pcq.id,
          ok: false,
          error_message: 'شناسه سفارش نامعتبر است.',
        });
        return;
      }

      const found = await db
        .select()
        .from(orders)
        .where(eq(orders.orderCode, payload.orderCode))
        .limit(1);

      const order = found[0];
      if (!order) {
        await callTelegramApi('answerPreCheckoutQuery', {
          pre_checkout_query_id: pcq.id,
          ok: false,
          error_message: 'سفارش در پایگاه داده یافت نشد.',
        });
        return;
      }

      if (order.status === 'paid') {
        await callTelegramApi('answerPreCheckoutQuery', {
          pre_checkout_query_id: pcq.id,
          ok: false,
          error_message: 'این سفارش قبلاً پرداخت و فعال شده است.',
        });
        return;
      }

      if (pcq.currency !== 'XTR' || pcq.total_amount !== order.totalStars) {
        await callTelegramApi('answerPreCheckoutQuery', {
          pre_checkout_query_id: pcq.id,
          ok: false,
          error_message: 'مبلغ یا واحد پرداخت با فاکتور سفارش مطابقت ندارد.',
        });
        return;
      }

      // Check duplicate enrollment
      const items = await db
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, order.id));
      const courseIds = items.map((i) => i.courseId);
      if (courseIds.length > 0) {
        const alreadyEnrolled = await db
          .select()
          .from(enrollments)
          .where(and(eq(enrollments.userId, order.userId), inArray(enrollments.courseId, courseIds)));
        if (alreadyEnrolled.length === courseIds.length) {
          await callTelegramApi('answerPreCheckoutQuery', {
            pre_checkout_query_id: pcq.id,
            ok: false,
            error_message: 'دوره این سفارش هم‌اکنون در پنل شما فعال است.',
          });
          return;
        }
      }

      await callTelegramApi('answerPreCheckoutQuery', {
        pre_checkout_query_id: pcq.id,
        ok: true,
      });
    } catch (err) {
      console.error('Pre-checkout validation failed:', err);
      await callTelegramApi('answerPreCheckoutQuery', {
        pre_checkout_query_id: pcq.id,
        ok: false,
        error_message: 'خطا در بررسی سفارش. لطفاً دوباره تلاش کنید.',
      });
    }
    return;
  }

  // 2. Successful Payment confirmation
  if (update.message?.successful_payment) {
    const msg = update.message;
    const sp = msg.successful_payment!;
    const chatId = msg.chat.id;
    const telegramUserId = String(msg.from?.id ?? chatId);

    try {
      const parsed = JSON.parse(sp.invoice_payload) as { orderCode?: string };
      const orderCode = parsed.orderCode || '';

      const result = await verifyAndActivateOrderPayment({
        orderCode,
        telegramChargeId: sp.telegram_payment_charge_id,
        telegramUserId,
        totalStarsPaid: sp.total_amount,
        currency: sp.currency,
      });

      const appUrl = (process.env['APP_URL'] || '').replace(/\/$/, '');

      if (result.activated) {
        await logAudit(
          null,
          'telegram_payment_success',
          `Order ${orderCode} paid via Telegram Stars (${sp.total_amount} XTR). Charge: ${sp.telegram_payment_charge_id}`,
        );

        await callTelegramApi('sendMessage', {
          chat_id: chatId,
          text:
            `✅ پرداخت شما با موفقیت تأیید شد!\n\n` +
            `🧾 کد سفارش: ${orderCode}\n` +
            `⭐️ مبلغ پرداختی: ${sp.total_amount} XTR\n` +
            `🔐 شناسه تراکنش: ${sp.telegram_payment_charge_id}\n\n` +
            `دسترسی دوره(های) خریداری‌شده هم‌اکنون در پنل دانشجویی شما در وب‌سایت فعال شده است.`,
          reply_markup: appUrl
            ? {
                inline_keyboard: [[{ text: '🎓 ورود به پنل دانشجو و مشاهده دوره', url: appUrl }]],
              }
            : undefined,
        });
      } else if (result.alreadyPaid) {
        await callTelegramApi('sendMessage', {
          chat_id: chatId,
          text: `سفارش ${orderCode} پیش از این با موفقیت ثبت و فعال شده است.`,
        });
      } else {
        await logAudit(null, 'telegram_payment_error', `Order ${orderCode} failed: ${result.reason}`);
        await callTelegramApi('sendMessage', {
          chat_id: chatId,
          text: `خطا در فعال‌سازی سفارش ${orderCode}: ${result.reason || 'لطفاً با پشتیبانی آکادمی تماس بگیرید.'}`,
        });
      }
    } catch (err) {
      console.error('Successful payment processing error:', err);
      await logAudit(null, 'telegram_payment_exception', String(err));
    }
    return;
  }

  // 3. Callback Query handling
  if (update.callback_query) {
    const cq = update.callback_query;
    const chatId = cq.message?.chat.id ?? cq.from.id;
    const data = cq.data || '';

    await callTelegramApi('answerCallbackQuery', { callback_query_id: cq.id });

    if (data === 'myorders') {
      await sendUserOrdersList(chatId, String(cq.from.id));
      return;
    }

    if (data.startsWith('order_')) {
      const orderCode = data.slice('order_'.length);
      await sendOrderInvoiceToChat(chatId, orderCode, String(cq.from.id));
      return;
    }
    return;
  }

  // 4. Text commands (/start, /myorders, /courses)
  const message = update.message;
  if (!message?.text) return;

  const chatId = message.chat.id;
  const telegramUserId = String(message.from?.id ?? chatId);
  const text = message.text.trim();

  if (text.startsWith('/start')) {
    const parts = text.split(/\s+/);
    const param = parts[1] || '';

    if (param.startsWith('order_')) {
      const orderCode = param.slice('order_'.length).trim();
      await sendOrderInvoiceToChat(chatId, orderCode, telegramUserId);
      return;
    }

    const appUrl = (process.env['APP_URL'] || '').replace(/\/$/, '');
    const activeCourses = await db
      .select()
      .from(courses)
      .where(eq(courses.isPublished, true))
      .orderBy(courses.sortOrder);

    const courseListText = activeCourses
      .slice(0, 6)
      .map((c) => `• ${c.title} (${c.priceStars} ⭐️ XTR)`)
      .join('\n');

    await callTelegramApi('sendMessage', {
      chat_id: chatId,
      text:
        `🏥 به ربات رسمی آکادمی آموزش تکنسین داروخانه خوش آمدید!\n\n` +
        `از طریق این ربات می‌توانید بسته‌های آموزشی خود را با پرداخت امن Telegram Stars (XTR) فعال کنید.\n\n` +
        `📚 دوره‌های فعال:\n${courseListText || 'به زودی...'}\n\n` +
        `برای خرید، از وب‌سایت آکادمی بسته مورد نظر را انتخاب کرده و روی دکمه «خرید با ربات تلگرام» کلیک کنید یا برای مشاهده سفارش‌های خود از دستور /myorders استفاده نمایید.`,
      reply_markup: {
        inline_keyboard: [
          ...(appUrl ? [[{ text: '🌐 ورود به وب‌سایت آکادمی', url: appUrl }]] : []),
          [{ text: '🧾 مشاهده سفارش‌های من', callback_data: 'myorders' }],
        ],
      },
    });
    return;
  }

  if (text === '/myorders') {
    await sendUserOrdersList(chatId, telegramUserId);
  }
}

async function sendUserOrdersList(chatId: number, telegramUserId: string) {
  const userOrders = await db
    .select()
    .from(orders)
    .where(eq(orders.telegramUserId, telegramUserId))
    .orderBy(desc(orders.createdAt))
    .limit(10);

  if (userOrders.length === 0) {
    await callTelegramApi('sendMessage', {
      chat_id: chatId,
      text: 'هنوز سفارشی با این حساب تلگرام ثبت نشده است. لطفاً از وب‌سایت آکادمی اقدام به ثبت سفارش کنید.',
    });
    return;
  }

  const lines = userOrders.map((o) => {
    const statusLabel =
      o.status === 'paid' ? '✅ پرداخت و فعال‌شده' : o.status === 'pending' ? '⏳ در انتظار پرداخت' : '❌ ناموفق';
    return `• کد ${o.orderCode} | ${o.totalStars} ⭐️ | ${statusLabel}`;
  });

  await callTelegramApi('sendMessage', {
    chat_id: chatId,
    text: `🧾 آخرین سفارش‌های شما:\n\n${lines.join('\n')}`,
  });
}

let pollingActive = false;

export async function startTelegramPollingIfEnabled(): Promise<void> {
  if (pollingActive) return;
  if (process.env['TELEGRAM_USE_POLLING'] !== 'true') return;
  const token = getTelegramBotToken();
  if (!token) return;

  pollingActive = true;
  let offset = 0;

  const poll = async () => {
    while (pollingActive) {
      try {
        const res = await callTelegramApi<TelegramUpdate[]>('getUpdates', {
          offset,
          timeout: 25,
          allowed_updates: ['message', 'pre_checkout_query', 'callback_query'],
        });
        if (res.ok && Array.isArray(res.result)) {
          for (const upd of res.result) {
            offset = upd.update_id + 1;
            await handleTelegramUpdate(upd);
          }
        }
      } catch (err) {
        console.error('Telegram polling error:', err);
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  };

  void poll();
}
