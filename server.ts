import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import * as dotenv from 'dotenv';
import express from 'express';
import { and, count, desc, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './src/db/index.ts';
import {
  announcements,
  auditLogs,
  certificates,
  courseLessons,
  courses,
  enrollments,
  examAttempts,
  examQuestions,
  exams,
  orderItems,
  orders,
  pharmacologyDrugs,
  prescriptionCases,
  siteSettings,
  supportMessages,
  technicianModules,
  users,
} from './src/db/schema.ts';
import { requireAdmin, requireAuth, optionalAuth, type AuthRequest } from './src/server/auth-middleware.ts';
import { buildAcademyHandoutPdf } from './src/server/pdf-generator.ts';
import { buildProjectSourceZip } from './src/server/zip-exporter.ts';
import {
  createRateLimiter,
  getClientIp,
  hashPassword,
  logAudit,
  signSessionToken,
  verifyPassword,
} from './src/server/security.ts';
import { ensureSeeded } from './src/server/seed.ts';
import {
  callTelegramApi,
  getTelegramBotToken,
  getTelegramBotUsername,
  getTelegramWebhookSecret,
  handleTelegramUpdate,
  startTelegramPollingIfEnabled,
  type TelegramUpdate,
} from './src/server/telegram-bot.ts';

dotenv.config();

const app = express();
const PORT = 3000;
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

app.set('trust proxy', 1);
app.use(express.json({ limit: '15mb' }));

// Security headers (iframe-compatible for AI Studio preview)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const authLimiter = createRateLimiter(60_000, 25);
const writeLimiter = createRateLimiter(60_000, 40);

function sanitizeUser(u: typeof users.$inferSelect) {
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    phone: u.phone || '',
    telegramUsername: u.telegramUsername || '',
    telegramChatId: u.telegramChatId || '',
    role: u.role,
    isActive: u.isActive,
    createdAt: u.createdAt,
  };
}

function getEffectiveTomanPrice(priceToman: number, discountPercent: number): number {
  const clamped = Math.max(0, Math.min(90, discountPercent));
  return Math.round(priceToman * (1 - clamped / 100));
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// ==================== AUTH ROUTES ====================

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'نام و نام خانوادگی حداقل ۲ کاراکتر باشد').max(120),
  email: z.string().trim().email('ایمیل معتبر وارد کنید').max(160),
  password: z.string().min(8, 'رمز عبور باید حداقل ۸ کاراکتر باشد').max(128),
  phone: z.string().trim().max(30).optional(),
  telegramUsername: z.string().trim().max(64).optional(),
});

app.post('/api/auth/register', authLimiter, async (req, res) => {
  try {
    await ensureSeeded();
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'اطلاعات نامعتبر است.' });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing[0]) {
      res.status(409).json({ error: 'حسابی با این ایمیل از قبل وجود دارد.' });
      return;
    }

    const adminCountRes = await db
      .select({ value: count() })
      .from(users)
      .where(eq(users.role, 'admin'));
    const isFirstAdmin =
      email === 'farhadfaraji38@gmail.com' || (adminCountRes[0]?.value ?? 0) === 0;

    const passwordHash = hashPassword(parsed.data.password);
    const inserted = await db
      .insert(users)
      .values({
        email,
        passwordHash,
        fullName: parsed.data.fullName,
        phone: parsed.data.phone || '',
        telegramUsername: (parsed.data.telegramUsername || '').replace(/^@/, ''),
        role: isFirstAdmin ? 'admin' : 'student',
        isActive: true,
      })
      .returning();

    const user = inserted[0]!;
    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role === 'admin' ? 'admin' : 'student',
    });

    await logAudit(user.id, 'user_register', `Registered ${user.email}`, getClientIp(req));
    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    console.error('Register failed:', err);
    res.status(500).json({ error: 'خطا در ثبت‌نام کاربر. لطفاً دوباره تلاش کنید.' });
  }
});

const loginSchema = z.object({
  email: z.string().trim().email('ایمیل معتبر وارد کنید'),
  password: z.string().min(1, 'رمز عبور را وارد کنید'),
});

app.post('/api/auth/login', authLimiter, async (req, res) => {
  try {
    await ensureSeeded();
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'ورودی نامعتبر است.' });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const found = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const user = found[0];
    if (!user || !user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
      await logAudit(null, 'login_failed', `Failed login attempt for ${email}`, getClientIp(req));
      res.status(401).json({ error: 'ایمیل یا رمز عبور اشتباه است.' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: 'حساب کاربری شما غیرفعال شده است.' });
      return;
    }

    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role === 'admin' ? 'admin' : 'student',
    });

    await logAudit(user.id, 'user_login', `Password login ${user.email}`, getClientIp(req));
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    console.error('Login failed:', err);
    res.status(500).json({ error: 'خطا در ورود به حساب کاربری.' });
  }
});

app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const user = req.dbUser!;
    const userEnrollments = await db
      .select({ courseId: enrollments.courseId })
      .from(enrollments)
      .where(eq(enrollments.userId, user.id));

    await logAudit(user.id, 'session_verify', `Verified session for ${user.email}`, getClientIp(req));
    res.json({
      user: {
        ...user,
        phone: user.phone || '',
        telegramUsername: user.telegramUsername || '',
        telegramChatId: user.telegramChatId || '',
      },
      enrolledCourseIds: userEnrollments.map((e) => e.courseId),
    });
  } catch (err) {
    console.error('Failed to get /api/auth/me:', err);
    res.status(500).json({ error: 'خطا در دریافت اطلاعات کاربری.' });
  }
});

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional(),
  telegramUsername: z.string().trim().max(64).optional(),
});

app.put('/api/auth/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'اطلاعات پروفایل معتبر نیست.' });
      return;
    }

    const updated = await db
      .update(users)
      .set({
        fullName: parsed.data.fullName,
        phone: parsed.data.phone ?? '',
        telegramUsername: (parsed.data.telegramUsername ?? '').replace(/^@/, ''),
      })
      .where(eq(users.id, req.dbUser!.id))
      .returning();

    res.json({ user: sanitizeUser(updated[0]!) });
  } catch (err) {
    console.error('Profile update failed:', err);
    res.status(500).json({ error: 'به‌روزرسانی پروفایل انجام نشد.' });
  }
});

// ==================== PUBLIC ACADEMY CONTENT ====================

app.get('/api/academy/bootstrap', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();

    const [
      settingsRows,
      courseRows,
      drugRows,
      prescriptionRows,
      moduleRows,
      announcementRows,
      examCountRows,
      questionCountRows,
    ] = await Promise.all([
      db.select().from(siteSettings),
      db.select().from(courses).where(eq(courses.isPublished, true)).orderBy(courses.sortOrder, courses.id),
      db.select().from(pharmacologyDrugs).where(eq(pharmacologyDrugs.isPublished, true)).orderBy(pharmacologyDrugs.id),
      db.select().from(prescriptionCases).orderBy(prescriptionCases.id),
      db.select().from(technicianModules).orderBy(technicianModules.sortOrder, technicianModules.id),
      db.select().from(announcements).where(eq(announcements.isActive, true)).orderBy(desc(announcements.createdAt)),
      db.select({ value: count() }).from(exams).where(eq(exams.isPublished, true)),
      db.select({ value: count() }).from(examQuestions),
    ]);

    const settings: Record<string, string> = {};
    for (const s of settingsRows) settings[s.key] = s.value;
    settings['telegram_bot_username'] = settings['telegram_bot_username'] || getTelegramBotUsername();

    let enrolledCourseIds: number[] = [];
    if (req.dbUser) {
      const enr = await db
        .select({ courseId: enrollments.courseId })
        .from(enrollments)
        .where(eq(enrollments.userId, req.dbUser.id));
      enrolledCourseIds = enr.map((e) => e.courseId);
    }

    res.json({
      settings,
      courses: courseRows.map((c) => ({
        ...c,
        finalPriceToman: getEffectiveTomanPrice(c.priceToman, c.discountPercent),
        syllabus: JSON.parse(c.syllabusJson || '[]') as string[],
      })),
      drugs: drugRows,
      prescriptions: prescriptionRows.map((p) => ({
        ...p,
        lines: JSON.parse(p.prescriptionLinesJson || '[]'),
        quizOptions: JSON.parse(p.quizOptionsJson || '[]') as string[],
      })),
      technicianModules: moduleRows.map((m) => ({
        ...m,
        keyPoints: JSON.parse(m.keyPointsJson || '[]') as string[],
        checklist: JSON.parse(m.checklistJson || '[]') as string[],
      })),
      announcements: announcementRows,
      stats: {
        coursesCount: courseRows.length,
        drugsCount: drugRows.length,
        prescriptionsCount: prescriptionRows.length,
        examsCount: examCountRows[0]?.value ?? 0,
        questionsCount: questionCountRows[0]?.value ?? 0,
      },
      enrolledCourseIds,
    });
  } catch (err) {
    console.error('Bootstrap failed:', err);
    res.status(500).json({ error: 'خطا در بارگذاری اطلاعات آکادمی.' });
  }
});

app.get('/api/courses/:id', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const courseId = Number(req.params.id);
    if (!Number.isInteger(courseId) || courseId <= 0) {
      res.status(400).json({ error: 'شناسه دوره نامعتبر است.' });
      return;
    }

    const found = await db.select().from(courses).where(eq(courses.id, courseId)).limit(1);
    const course = found[0];
    if (!course) {
      res.status(404).json({ error: 'دوره یافت نشد.' });
      return;
    }

    const lessons = await db
      .select()
      .from(courseLessons)
      .where(eq(courseLessons.courseId, course.id))
      .orderBy(courseLessons.sortOrder, courseLessons.id);

    let isEnrolled = false;
    if (req.dbUser) {
      if (req.dbUser.role === 'admin') {
        isEnrolled = true;
      } else {
        const enr = await db
          .select()
          .from(enrollments)
          .where(and(eq(enrollments.userId, req.dbUser.id), eq(enrollments.courseId, course.id)))
          .limit(1);
        isEnrolled = Boolean(enr[0]);
      }
    }

    res.json({
      course: {
        ...course,
        finalPriceToman: getEffectiveTomanPrice(course.priceToman, course.discountPercent),
        syllabus: JSON.parse(course.syllabusJson || '[]') as string[],
      },
      isEnrolled,
      lessons: lessons.map((l) => ({
        id: l.id,
        courseId: l.courseId,
        title: l.title,
        lessonType: l.lessonType,
        durationMinutes: l.durationMinutes,
        summary: l.summary,
        fileName: l.fileName,
        isFreePreview: l.isFreePreview,
        sortOrder: l.sortOrder,
        // Never leak protected download URLs unless free preview or enrolled
        contentUrl: l.isFreePreview || isEnrolled ? l.contentUrl : null,
      })),
    });
  } catch (err) {
    console.error('Course detail error:', err);
    res.status(500).json({ error: 'خطا در دریافت جزئیات دوره.' });
  }
});

// Protected lesson download / handout delivery
app.get('/api/lessons/:lessonId/download', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const lessonId = Number(req.params.lessonId);
    if (!Number.isInteger(lessonId) || lessonId <= 0) {
      res.status(400).json({ error: 'شناسه جلسه نامعتبر است.' });
      return;
    }

    const foundLessons = await db
      .select()
      .from(courseLessons)
      .where(eq(courseLessons.id, lessonId))
      .limit(1);
    const lesson = foundLessons[0];
    if (!lesson) {
      res.status(404).json({ error: 'جلسه یا فایل آموزشی یافت نشد.' });
      return;
    }

    if (!lesson.isFreePreview) {
      if (!req.dbUser) {
        res.status(401).json({ error: 'برای دریافت فایل‌های پولی ابتدا وارد حساب خود شوید.' });
        return;
      }
      if (req.dbUser.role !== 'admin') {
        const enr = await db
          .select()
          .from(enrollments)
          .where(and(eq(enrollments.userId, req.dbUser.id), eq(enrollments.courseId, lesson.courseId)))
          .limit(1);
        if (!enr[0]) {
          res.status(403).json({ error: 'شما هنوز این بسته آموزشی را خریداری نکرده‌اید.' });
          return;
        }
      }
    }

    // If uploaded file exists safely under UPLOADS_DIR, stream it
    if (lesson.contentUrl.startsWith('/uploads/')) {
      const safeRel = lesson.contentUrl.replace(/^\/uploads\//, '');
      const resolved = path.resolve(UPLOADS_DIR, safeRel);
      if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(403).json({ error: 'مسیر فایل غیرمجاز است.' });
        return;
      }
      if (fs.existsSync(resolved)) {
        res.download(resolved, lesson.fileName || path.basename(resolved));
        return;
      }
    }

    // Otherwise generate a valid PDF handout for this lesson
    const courseRows = await db
      .select()
      .from(courses)
      .where(eq(courses.id, lesson.courseId))
      .limit(1);
    const course = courseRows[0];
    const pdfBuf = buildAcademyHandoutPdf(
      course?.slug || 'Pharmacy Technician Academy',
      `Lesson #${lesson.id} - ${lesson.lessonType.toUpperCase()} Study Guide`,
      [
        `Course ID: ${lesson.courseId}`,
        `Instructor: ${course?.instructor || 'Academy Faculty'}`,
        `Duration: ${lesson.durationMinutes} minutes`,
        `Access Level: ${lesson.isFreePreview ? 'Free Preview' : 'Enrolled Student License'}`,
        'Key Clinical Reminders:',
        '1. Always verify Right Patient, Right Drug, Right Dose, Right Route, Right Time.',
        '2. Maintain FEFO (First Expired, First Out) shelf rotation in dispensary.',
        '3. Cold-chain biologics and insulins require 2C - 8C continuous monitoring.',
        '4. Double-check LASA (Look-Alike, Sound-Alike) medications before dispensing.',
      ],
    );

    const downloadName = lesson.fileName || `academy-lesson-${lesson.id}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
    res.send(pdfBuf);
  } catch (err) {
    console.error('Lesson download error:', err);
    res.status(500).json({ error: 'خطا در آماده‌سازی فایل آموزشی.' });
  }
});

// ==================== ORDERS & TELEGRAM BOT CHECKOUT ====================

const createOrderSchema = z.object({
  courseIds: z.array(z.number().int().positive()).min(1, 'حداقل یک دوره انتخاب کنید').max(20),
});

app.post('/api/orders', requireAuth, writeLimiter, async (req: AuthRequest, res) => {
  try {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'سفارش نامعتبر است.' });
      return;
    }

    const uniqueCourseIds = Array.from(new Set(parsed.data.courseIds));
    const userId = req.dbUser!.id;

    // Prevent duplicate purchase of already enrolled courses
    const existingEnrollments = await db
      .select({ courseId: enrollments.courseId })
      .from(enrollments)
      .where(and(eq(enrollments.userId, userId), inArray(enrollments.courseId, uniqueCourseIds)));

    if (existingEnrollments.length > 0) {
      res.status(409).json({
        error: 'شما قبلاً یکی از بسته‌های انتخابی را خریداری و فعال کرده‌اید. از پنل دانشجو وارد شوید.',
        alreadyOwnedCourseIds: existingEnrollments.map((e) => e.courseId),
      });
      return;
    }

    const selectedCourses = await db
      .select()
      .from(courses)
      .where(and(inArray(courses.id, uniqueCourseIds), eq(courses.isPublished, true)));

    if (selectedCourses.length !== uniqueCourseIds.length) {
      res.status(404).json({ error: 'برخی از بسته‌های انتخاب‌شده یافت نشدند یا غیرفعال هستند.' });
      return;
    }

    const totalToman = selectedCourses.reduce(
      (sum, c) => sum + getEffectiveTomanPrice(c.priceToman, c.discountPercent),
      0,
    );
    const totalStars = selectedCourses.reduce((sum, c) => sum + Math.max(1, c.priceStars), 0);

    const orderCode = `ORD_${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    const createdOrder = await db.transaction(async (tx) => {
      const insertedOrder = await tx
        .insert(orders)
        .values({
          orderCode,
          userId,
          totalToman,
          totalStars,
          status: 'pending',
          paymentMethod: 'telegram_stars',
        })
        .returning();

      const order = insertedOrder[0]!;
      for (const course of selectedCourses) {
        await tx.insert(orderItems).values({
          orderId: order.id,
          courseId: course.id,
          priceToman: getEffectiveTomanPrice(course.priceToman, course.discountPercent),
          priceStars: Math.max(1, course.priceStars),
        });
      }
      return order;
    });

    const botUsername = getTelegramBotUsername();
    const telegramDeepLink = `https://t.me/${botUsername}?start=order_${createdOrder.orderCode}`;

    await logAudit(
      userId,
      'order_created',
      `Created order ${createdOrder.orderCode} (${totalStars} XTR / ${totalToman} Toman)`,
      getClientIp(req),
    );

    res.status(201).json({
      order: createdOrder,
      items: selectedCourses.map((c) => ({
        courseId: c.id,
        title: c.title,
        priceToman: getEffectiveTomanPrice(c.priceToman, c.discountPercent),
        priceStars: c.priceStars,
      })),
      telegramDeepLink,
      botUsername,
    });
  } catch (err) {
    console.error('Create order error:', err);
    res.status(500).json({ error: 'خطا در ثبت سفارش.' });
  }
});

app.get('/api/orders/:orderCode/status', requireAuth, async (req: AuthRequest, res) => {
  try {
    const orderCode = String(req.params.orderCode || '').trim();
    const found = await db
      .select()
      .from(orders)
      .where(and(eq(orders.orderCode, orderCode), eq(orders.userId, req.dbUser!.id)))
      .limit(1);

    const order = found[0];
    if (!order) {
      res.status(404).json({ error: 'سفارش یافت نشد.' });
      return;
    }

    res.json({
      order,
      botUsername: getTelegramBotUsername(),
      telegramDeepLink: `https://t.me/${getTelegramBotUsername()}?start=order_${order.orderCode}`,
    });
  } catch (err) {
    console.error('Order status error:', err);
    res.status(500).json({ error: 'خطا در بررسی وضعیت سفارش.' });
  }
});

// ==================== TELEGRAM WEBHOOK ====================

app.post('/api/telegram/webhook', async (req, res) => {
  const configuredSecret = getTelegramWebhookSecret();
  if (configuredSecret) {
    const headerSecret = req.headers['x-telegram-bot-api-secret-token'];
    if (headerSecret !== configuredSecret) {
      res.status(401).json({ error: 'Unauthorized webhook secret' });
      return;
    }
  }

  try {
    await ensureSeeded();
    const update = req.body as TelegramUpdate;
    await handleTelegramUpdate(update);
    res.json({ ok: true });
  } catch (err) {
    console.error('Telegram webhook processing error:', err);
    res.status(200).json({ ok: true }); // Return 200 to prevent Telegram infinite retry storms
  }
});

// ==================== STUDENT PANEL & EXAMS ====================

app.get('/api/student/dashboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const userId = req.dbUser!.id;

    const [
      userEnrollments,
      userOrders,
      publishedExams,
      userAttempts,
      userCerts,
      userMessages,
    ] = await Promise.all([
      db
        .select({
          enrollmentId: enrollments.id,
          activatedAt: enrollments.activatedAt,
          course: courses,
        })
        .from(enrollments)
        .innerJoin(courses, eq(enrollments.courseId, courses.id))
        .where(eq(enrollments.userId, userId))
        .orderBy(desc(enrollments.activatedAt)),
      db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt)),
      db.select().from(exams).where(eq(exams.isPublished, true)).orderBy(exams.id),
      db
        .select()
        .from(examAttempts)
        .where(eq(examAttempts.userId, userId))
        .orderBy(desc(examAttempts.completedAt)),
      db
        .select()
        .from(certificates)
        .where(eq(certificates.userId, userId))
        .orderBy(desc(certificates.issuedAt)),
      db
        .select()
        .from(supportMessages)
        .where(eq(supportMessages.userId, userId))
        .orderBy(desc(supportMessages.createdAt)),
    ]);

    const enrolledCourseIds = userEnrollments.map((e) => e.course.id);
    const lessonsForEnrolled =
      enrolledCourseIds.length > 0
        ? await db
            .select()
            .from(courseLessons)
            .where(inArray(courseLessons.courseId, enrolledCourseIds))
            .orderBy(courseLessons.sortOrder, courseLessons.id)
        : [];

    const orderIds = userOrders.map((o) => o.id);
    const allOrderItems =
      orderIds.length > 0
        ? await db
            .select({
              orderId: orderItems.orderId,
              courseId: orderItems.courseId,
              title: courses.title,
              priceToman: orderItems.priceToman,
              priceStars: orderItems.priceStars,
            })
            .from(orderItems)
            .innerJoin(courses, eq(orderItems.courseId, courses.id))
            .where(inArray(orderItems.orderId, orderIds))
        : [];

    const questionCounts = await db
      .select({
        examId: examQuestions.examId,
        count: count(),
      })
      .from(examQuestions)
      .groupBy(examQuestions.examId);

    const qCountMap = new Map(questionCounts.map((q) => [q.examId, q.count]));

    res.json({
      enrolledCourses: userEnrollments.map((e) => ({
        ...e.course,
        activatedAt: e.activatedAt,
        lessons: lessonsForEnrolled.filter((l) => l.courseId === e.course.id),
      })),
      orders: userOrders.map((o) => ({
        ...o,
        telegramDeepLink: `https://t.me/${getTelegramBotUsername()}?start=order_${o.orderCode}`,
        items: allOrderItems.filter((i) => i.orderId === o.id),
      })),
      exams: publishedExams.map((ex) => ({
        ...ex,
        questionCount: qCountMap.get(ex.id) ?? 0,
        attemptsUsed: userAttempts.filter((a) => a.examId === ex.id).length,
      })),
      attempts: userAttempts,
      certificates: userCerts,
      supportMessages: userMessages,
    });
  } catch (err) {
    console.error('Student dashboard error:', err);
    res.status(500).json({ error: 'خطا در دریافت اطلاعات پنل دانشجو.' });
  }
});

app.get('/api/exams/:examId/start', requireAuth, async (req: AuthRequest, res) => {
  try {
    const examId = Number(req.params.examId);
    if (!Number.isInteger(examId) || examId <= 0) {
      res.status(400).json({ error: 'شناسه آزمون نامعتبر است.' });
      return;
    }

    const foundExams = await db.select().from(exams).where(eq(exams.id, examId)).limit(1);
    const exam = foundExams[0];
    if (!exam || !exam.isPublished) {
      res.status(404).json({ error: 'آزمون یافت نشد.' });
      return;
    }

    const priorAttempts = await db
      .select()
      .from(examAttempts)
      .where(and(eq(examAttempts.examId, examId), eq(examAttempts.userId, req.dbUser!.id)));

    if (!exam.allowRetake && priorAttempts.length > 0) {
      res.status(403).json({ error: 'امکان شرکت مجدد در این آزمون توسط مدیر غیرفعال شده است.' });
      return;
    }

    if (priorAttempts.length >= exam.maxAttempts) {
      res.status(403).json({ error: `سقف مجاز شرکت در این آزمون (${exam.maxAttempts} بار) تکمیل شده است.` });
      return;
    }

    const questions = await db
      .select()
      .from(examQuestions)
      .where(eq(examQuestions.examId, examId))
      .orderBy(examQuestions.sortOrder, examQuestions.id);

    res.json({
      exam,
      questions: questions.map((q) => ({
        id: q.id,
        questionText: q.questionText,
        options: JSON.parse(q.optionsJson) as string[],
      })),
    });
  } catch (err) {
    console.error('Start exam error:', err);
    res.status(500).json({ error: 'خطا در شروع آزمون.' });
  }
});

const submitExamSchema = z.object({
  answers: z.record(z.string(), z.number().int().min(0).max(3)),
});

app.post('/api/exams/:examId/submit', requireAuth, writeLimiter, async (req: AuthRequest, res) => {
  try {
    const examId = Number(req.params.examId);
    const parsed = submitExamSchema.safeParse(req.body);
    if (!Number.isInteger(examId) || examId <= 0 || !parsed.success) {
      res.status(400).json({ error: 'پاسخنامه ارسالی نامعتبر است.' });
      return;
    }

    const foundExams = await db.select().from(exams).where(eq(exams.id, examId)).limit(1);
    const exam = foundExams[0];
    if (!exam) {
      res.status(404).json({ error: 'آزمون یافت نشد.' });
      return;
    }

    const questions = await db
      .select()
      .from(examQuestions)
      .where(eq(examQuestions.examId, examId))
      .orderBy(examQuestions.sortOrder, examQuestions.id);

    if (questions.length === 0) {
      res.status(400).json({ error: 'این آزمون هنوز سؤالی ندارد.' });
      return;
    }

    let correctCount = 0;
    const review = questions.map((q) => {
      const selected = parsed.data.answers[String(q.id)] ?? -1;
      const isCorrect = selected === q.correctIndex;
      if (isCorrect) correctCount += 1;
      return {
        questionId: q.id,
        questionText: q.questionText,
        options: JSON.parse(q.optionsJson) as string[],
        selectedIndex: selected,
        correctIndex: q.correctIndex,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const scorePercent = Math.round((correctCount / questions.length) * 100);
    const passed = scorePercent >= exam.passingScore;

    const insertedAttempt = await db
      .insert(examAttempts)
      .values({
        examId,
        userId: req.dbUser!.id,
        answersJson: JSON.stringify(parsed.data.answers),
        scorePercent,
        passed,
      })
      .returning();

    let issuedCertificate: typeof certificates.$inferSelect | null = null;
    if (passed) {
      const existingCert = await db
        .select()
        .from(certificates)
        .where(and(eq(certificates.userId, req.dbUser!.id), eq(certificates.examId, examId)))
        .limit(1);

      if (!existingCert[0]) {
        const certCode = `CERT-${crypto.randomBytes(3).toString('hex').toUpperCase()}-${examId}`;
        const createdCert = await db
          .insert(certificates)
          .values({
            certificateCode: certCode,
            userId: req.dbUser!.id,
            courseId: exam.courseId,
            examId: exam.id,
            title: `گواهی قبولی ${exam.title}`,
            scorePercent,
          })
          .returning();
        issuedCertificate = createdCert[0] || null;
      } else {
        issuedCertificate = existingCert[0];
      }
    }

    await logAudit(
      req.dbUser!.id,
      'exam_submitted',
      `Exam #${examId} submitted with ${scorePercent}% (passed=${passed})`,
      getClientIp(req),
    );

    res.json({
      attempt: insertedAttempt[0],
      scorePercent,
      passed,
      correctCount,
      totalQuestions: questions.length,
      passingScore: exam.passingScore,
      review,
      certificate: issuedCertificate,
    });
  } catch (err) {
    console.error('Submit exam error:', err);
    res.status(500).json({ error: 'خطا در تصحیح آزمون.' });
  }
});

// ==================== SUPPORT CONTACT FORM ====================

const supportSchema = z.object({
  senderName: z.string().trim().min(2).max(120),
  senderEmail: z.string().trim().email().max(160),
  subject: z.string().trim().min(3).max(180),
  message: z.string().trim().min(5).max(3000),
});

app.post('/api/support', optionalAuth, writeLimiter, async (req: AuthRequest, res) => {
  try {
    const parsed = supportSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'اطلاعات پیام نامعتبر است.' });
      return;
    }

    const inserted = await db
      .insert(supportMessages)
      .values({
        userId: req.dbUser?.id ?? null,
        senderName: parsed.data.senderName,
        senderEmail: parsed.data.senderEmail,
        subject: parsed.data.subject,
        message: parsed.data.message,
        status: 'open',
      })
      .returning();

    res.status(201).json({ supportMessage: inserted[0] });
  } catch (err) {
    console.error('Support message error:', err);
    res.status(500).json({ error: 'ارسال پیام با خطا مواجه شد.' });
  }
});

// ==================== ADMIN MANAGEMENT ROUTES ====================

app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
  try {
    await ensureSeeded();

    const [
      allUsers,
      allCourses,
      allLessons,
      allOrders,
      allExams,
      allQuestions,
      allDrugs,
      allPrescriptions,
      allSupport,
      allAnnouncements,
      allSettings,
      recentAudits,
      revenueRows,
    ] = await Promise.all([
      db.select().from(users).orderBy(desc(users.createdAt)),
      db.select().from(courses).orderBy(courses.sortOrder, courses.id),
      db.select().from(courseLessons).orderBy(courseLessons.courseId, courseLessons.sortOrder),
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db.select().from(exams).orderBy(exams.id),
      db.select().from(examQuestions).orderBy(examQuestions.examId, examQuestions.sortOrder),
      db.select().from(pharmacologyDrugs).orderBy(desc(pharmacologyDrugs.id)),
      db.select().from(prescriptionCases).orderBy(desc(prescriptionCases.id)),
      db.select().from(supportMessages).orderBy(desc(supportMessages.createdAt)),
      db.select().from(announcements).orderBy(desc(announcements.createdAt)),
      db.select().from(siteSettings),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(30),
      db
        .select({
          totalToman: sql<number>`coalesce(sum(${orders.totalToman}), 0)`,
          totalStars: sql<number>`coalesce(sum(${orders.totalStars}), 0)`,
          paidCount: count(),
        })
        .from(orders)
        .where(eq(orders.status, 'paid')),
    ]);

    const userMap = new Map(allUsers.map((u) => [u.id, u]));

    res.json({
      analytics: {
        totalUsers: allUsers.length,
        totalCourses: allCourses.length,
        totalOrders: allOrders.length,
        paidOrders: Number(revenueRows[0]?.paidCount ?? 0),
        revenueToman: Number(revenueRows[0]?.totalToman ?? 0),
        revenueStars: Number(revenueRows[0]?.totalStars ?? 0),
      },
      users: allUsers.map(sanitizeUser),
      courses: allCourses.map((c) => ({
        ...c,
        syllabus: JSON.parse(c.syllabusJson || '[]') as string[],
        lessons: allLessons.filter((l) => l.courseId === c.id),
      })),
      orders: allOrders.map((o) => ({
        ...o,
        userEmail: userMap.get(o.userId)?.email || '',
        userName: userMap.get(o.userId)?.fullName || '',
      })),
      exams: allExams.map((ex) => ({
        ...ex,
        questions: allQuestions
          .filter((q) => q.examId === ex.id)
          .map((q) => ({ ...q, options: JSON.parse(q.optionsJson) as string[] })),
      })),
      drugs: allDrugs,
      prescriptions: allPrescriptions,
      supportMessages: allSupport,
      announcements: allAnnouncements,
      settings: Object.fromEntries(allSettings.map((s) => [s.key, s.value])),
      auditLogs: recentAudits,
      telegram: {
        botUsername: getTelegramBotUsername(),
        tokenConfigured: Boolean(getTelegramBotToken()),
        webhookSecretConfigured: Boolean(getTelegramWebhookSecret()),
        webhookEndpoint: process.env['APP_URL']
          ? `${process.env['APP_URL'].replace(/\/$/, '')}/api/telegram/webhook`
          : '/api/telegram/webhook',
      },
    });
  } catch (err) {
    console.error('Admin overview failed:', err);
    res.status(500).json({ error: 'خطا در بارگذاری داشبورد مدیریت.' });
  }
});

// Admin: Create or update course
const courseUpsertSchema = z.object({
  id: z.number().int().positive().optional(),
  title: z.string().trim().min(3).max(180),
  subtitle: z.string().trim().min(3).max(260),
  category: z.enum(['pharmacology', 'prescription', 'technician', 'bundle']),
  description: z.string().trim().min(10).max(4000),
  priceToman: z.number().int().min(0).max(500_000_000),
  discountPercent: z.number().int().min(0).max(90),
  priceStars: z.number().int().min(1).max(100_000),
  coverImage: z.string().trim().min(1),
  instructor: z.string().trim().min(2).max(120),
  durationLabel: z.string().trim().min(2).max(120),
  level: z.string().trim().min(2).max(80),
  syllabus: z.array(z.string().trim().min(1)).default([]),
  isPublished: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
});

app.post('/api/admin/courses', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const parsed = courseUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'اطلاعات دوره نامعتبر است.' });
      return;
    }

    const d = parsed.data;
    if (d.id) {
      const updated = await db
        .update(courses)
        .set({
          title: d.title,
          subtitle: d.subtitle,
          category: d.category,
          description: d.description,
          priceToman: d.priceToman,
          discountPercent: d.discountPercent,
          priceStars: d.priceStars,
          coverImage: d.coverImage,
          instructor: d.instructor,
          durationLabel: d.durationLabel,
          level: d.level,
          syllabusJson: JSON.stringify(d.syllabus),
          isPublished: d.isPublished,
          isFeatured: d.isFeatured,
        })
        .where(eq(courses.id, d.id))
        .returning();
      res.json({ course: updated[0] });
      return;
    }

    const slug = `course-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const inserted = await db
      .insert(courses)
      .values({
        slug,
        title: d.title,
        subtitle: d.subtitle,
        category: d.category,
        description: d.description,
        priceToman: d.priceToman,
        discountPercent: d.discountPercent,
        priceStars: d.priceStars,
        coverImage: d.coverImage,
        instructor: d.instructor,
        durationLabel: d.durationLabel,
        level: d.level,
        syllabusJson: JSON.stringify(d.syllabus),
        isPublished: d.isPublished,
        isFeatured: d.isFeatured,
      })
      .returning();

    res.status(201).json({ course: inserted[0] });
  } catch (err) {
    console.error('Admin course upsert error:', err);
    res.status(500).json({ error: 'خطا در ذخیره بسته آموزشی.' });
  }
});

app.delete('/api/admin/courses/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'شناسه دوره نامعتبر است.' });
      return;
    }
    await db.delete(courses).where(eq(courses.id, id));
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete course error:', err);
    res.status(500).json({ error: 'حذف دوره انجام نشد.' });
  }
});

// Admin: Add lesson + safe file upload
const lessonSchema = z.object({
  courseId: z.number().int().positive(),
  title: z.string().trim().min(2).max(200),
  lessonType: z.enum(['video', 'pdf', 'article']),
  durationMinutes: z.number().int().min(1).max(600),
  contentUrl: z.string().trim().min(1).max(500).optional(),
  fileName: z.string().trim().max(180).optional(),
  fileBase64: z.string().max(12_000_000).optional(),
  summary: z.string().trim().max(1000).default(''),
  isFreePreview: z.boolean().default(false),
});

app.post('/api/admin/lessons', requireAdmin, async (req, res) => {
  try {
    const parsed = lessonSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'اطلاعات درس نامعتبر است.' });
      return;
    }

    const d = parsed.data;
    let finalUrl = d.contentUrl || `/api/lessons/protected-handout/${d.courseId}`;
    let storedFileName = d.fileName || `lesson-${Date.now()}.pdf`;

    if (d.fileBase64) {
      const cleanName = path.basename(storedFileName).replace(/[^a-zA-Z0-9._-]/g, '_');
      const diskName = `${Date.now()}-${cleanName}`;
      const resolved = path.resolve(UPLOADS_DIR, diskName);
      if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'نام فایل غیرمجاز است.' });
        return;
      }
      const rawBase64 = d.fileBase64.includes(',') ? d.fileBase64.split(',')[1] || '' : d.fileBase64;
      fs.writeFileSync(resolved, Buffer.from(rawBase64, 'base64'));
      finalUrl = `/uploads/${diskName}`;
      storedFileName = cleanName;
    }

    const inserted = await db
      .insert(courseLessons)
      .values({
        courseId: d.courseId,
        title: d.title,
        lessonType: d.lessonType,
        durationMinutes: d.durationMinutes,
        contentUrl: finalUrl,
        fileName: storedFileName,
        summary: d.summary,
        isFreePreview: d.isFreePreview,
      })
      .returning();

    res.status(201).json({ lesson: inserted[0] });
  } catch (err) {
    console.error('Admin lesson add error:', err);
    res.status(500).json({ error: 'خطا در افزودن درس.' });
  }
});

// Admin: Manage users (role / active status)
app.patch('/api/admin/users/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const targetId = Number(req.params.id);
    const body = z
      .object({
        role: z.enum(['student', 'admin']).optional(),
        isActive: z.boolean().optional(),
      })
      .safeParse(req.body);

    if (!Number.isInteger(targetId) || targetId <= 0 || !body.success) {
      res.status(400).json({ error: 'درخواست نامعتبر است.' });
      return;
    }

    if (targetId === req.dbUser!.id && body.data.role === 'student') {
      res.status(400).json({ error: 'نمی‌توانید سطح دسترسی مدیر فعلی را کاهش دهید.' });
      return;
    }

    const updated = await db
      .update(users)
      .set({
        ...(body.data.role !== undefined ? { role: body.data.role } : {}),
        ...(body.data.isActive !== undefined ? { isActive: body.data.isActive } : {}),
      })
      .where(eq(users.id, targetId))
      .returning();

    if (!updated[0]) {
      res.status(404).json({ error: 'کاربر یافت نشد.' });
      return;
    }

    await logAudit(
      req.dbUser!.id,
      'admin_user_update',
      `Updated user #${targetId}: ${JSON.stringify(body.data)}`,
      getClientIp(req),
    );
    res.json({ user: sanitizeUser(updated[0]) });
  } catch (err) {
    console.error('Admin user update error:', err);
    res.status(500).json({ error: 'خطا در تغییر اطلاعات کاربر.' });
  }
});

// Admin: Exams & Questions
app.post('/api/admin/exams', requireAdmin, async (req, res) => {
  try {
    const parsed = z
      .object({
        courseId: z.number().int().positive().nullable().optional(),
        title: z.string().trim().min(3).max(180),
        description: z.string().trim().min(5).max(1000),
        durationMinutes: z.number().int().min(1).max(180),
        passingScore: z.number().int().min(10).max(100),
        allowRetake: z.boolean().default(true),
        maxAttempts: z.number().int().min(1).max(20).default(3),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: 'اطلاعات آزمون نامعتبر است.' });
      return;
    }

    const inserted = await db
      .insert(exams)
      .values({
        courseId: parsed.data.courseId ?? null,
        title: parsed.data.title,
        description: parsed.data.description,
        durationMinutes: parsed.data.durationMinutes,
        passingScore: parsed.data.passingScore,
        allowRetake: parsed.data.allowRetake,
        maxAttempts: parsed.data.maxAttempts,
        isPublished: true,
      })
      .returning();

    res.status(201).json({ exam: inserted[0] });
  } catch (err) {
    console.error('Create exam error:', err);
    res.status(500).json({ error: 'خطا در ایجاد آزمون.' });
  }
});

app.post('/api/admin/exams/:examId/questions', requireAdmin, async (req, res) => {
  try {
    const examId = Number(req.params.examId);
    const parsed = z
      .object({
        questionText: z.string().trim().min(5).max(1000),
        options: z.array(z.string().trim().min(1)).length(4),
        correctIndex: z.number().int().min(0).max(3),
        explanation: z.string().trim().max(1000).default(''),
      })
      .safeParse(req.body);

    if (!Number.isInteger(examId) || examId <= 0 || !parsed.success) {
      res.status(400).json({ error: 'اطلاعات سؤال نامعتبر است.' });
      return;
    }

    const inserted = await db
      .insert(examQuestions)
      .values({
        examId,
        questionText: parsed.data.questionText,
        optionsJson: JSON.stringify(parsed.data.options),
        correctIndex: parsed.data.correctIndex,
        explanation: parsed.data.explanation,
      })
      .returning();

    res.status(201).json({ question: inserted[0] });
  } catch (err) {
    console.error('Add exam question error:', err);
    res.status(500).json({ error: 'خطا در ثبت سؤال آزمون.' });
  }
});

// Admin: Pharmacology Drugs CRUD
app.post('/api/admin/drugs', requireAdmin, async (req, res) => {
  try {
    const parsed = z
      .object({
        drugGroup: z.string().trim().min(2).max(120),
        genericName: z.string().trim().min(2).max(180),
        brandNames: z.string().trim().min(1).max(260),
        dosageForms: z.string().trim().min(2).max(260),
        educationalUses: z.string().trim().min(3).max(800),
        keyNotes: z.string().trim().min(3).max(1200),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: 'اطلاعات دارو کامل نیست.' });
      return;
    }

    const inserted = await db.insert(pharmacologyDrugs).values(parsed.data).returning();
    res.status(201).json({ drug: inserted[0] });
  } catch (err) {
    console.error('Create drug error:', err);
    res.status(500).json({ error: 'خطا در ثبت دارو.' });
  }
});

// Admin: Reply to support message
app.post('/api/admin/support/:id/reply', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z.object({ adminReply: z.string().trim().min(2).max(2000) }).safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: 'متن پاسخ نامعتبر است.' });
      return;
    }

    const updated = await db
      .update(supportMessages)
      .set({
        adminReply: parsed.data.adminReply,
        status: 'replied',
        repliedAt: new Date(),
      })
      .where(eq(supportMessages.id, id))
      .returning();

    res.json({ supportMessage: updated[0] });
  } catch (err) {
    console.error('Admin reply error:', err);
    res.status(500).json({ error: 'خطا در ثبت پاسخ.' });
  }
});

// Admin: Publish announcement
app.post('/api/admin/announcements', requireAdmin, async (req, res) => {
  try {
    const parsed = z
      .object({
        title: z.string().trim().min(3).max(180),
        body: z.string().trim().min(5).max(1500),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'اطلاعیه نامعتبر است.' });
      return;
    }

    const inserted = await db
      .insert(announcements)
      .values({ title: parsed.data.title, body: parsed.data.body, audience: 'all', isActive: true })
      .returning();
    res.status(201).json({ announcement: inserted[0] });
  } catch (err) {
    console.error('Create announcement error:', err);
    res.status(500).json({ error: 'خطا در انتشار اطلاعیه.' });
  }
});

// Admin: Update Site Settings & Identity
app.put('/api/admin/settings', requireAdmin, async (req, res) => {
  try {
    const parsed = z.record(z.string(), z.string().max(3000)).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'تنظیمات نامعتبر است.' });
      return;
    }

    for (const [key, value] of Object.entries(parsed.data)) {
      await db
        .insert(siteSettings)
        .values({ key, value })
        .onConflictDoUpdate({
          target: siteSettings.key,
          set: { value, updatedAt: new Date() },
        });
    }

    res.json({ ok: true });
  } catch (err) {
    console.error('Update settings error:', err);
    res.status(500).json({ error: 'خطا در ذخیره تنظیمات.' });
  }
});

// Admin: Telegram Bot Inspection & Webhook Setup
app.get('/api/admin/telegram/status', requireAdmin, async (_req, res) => {
  const token = getTelegramBotToken();
  if (!token) {
    res.json({
      configured: false,
      botUsername: getTelegramBotUsername(),
      message: 'متغیر TELEGRAM_BOT_TOKEN در تنظیمات سرور ثبت نشده است.',
    });
    return;
  }

  const [me, webhookInfo] = await Promise.all([
    callTelegramApi('getMe', {}),
    callTelegramApi('getWebhookInfo', {}),
  ]);

  res.json({
    configured: true,
    botUsername: getTelegramBotUsername(),
    me,
    webhookInfo,
  });
});

app.post('/api/admin/telegram/set-webhook', requireAdmin, async (req, res) => {
  const token = getTelegramBotToken();
  if (!token) {
    res.status(400).json({ error: 'ابتدا TELEGRAM_BOT_TOKEN را در متغیرهای محیطی سرور تنظیم کنید.' });
    return;
  }

  const appUrl = (process.env['APP_URL'] || '').replace(/\/$/, '');
  const customUrl = typeof req.body?.webhookUrl === 'string' ? req.body.webhookUrl.trim() : '';
  const targetUrl = customUrl || (appUrl ? `${appUrl}/api/telegram/webhook` : '');

  if (!targetUrl || !targetUrl.startsWith('https://')) {
    res.status(400).json({ error: 'آدرس Webhook معتبر با پروتکل HTTPS الزامی است.' });
    return;
  }

  const secret = getTelegramWebhookSecret();
  const result = await callTelegramApi('setWebhook', {
    url: targetUrl,
    ...(secret ? { secret_token: secret } : {}),
    allowed_updates: ['message', 'pre_checkout_query', 'callback_query'],
  });

  if (!result.ok) {
    res.status(400).json({ error: result.description || 'ثبت Webhook در تلگرام ناموفق بود.' });
    return;
  }

  res.json({ ok: true, webhookUrl: targetUrl, result });
});

app.get('/api/admin/export-source', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { buffer, fileCount } = buildProjectSourceZip(process.cwd());
    await logAudit(
      req.dbUser!.id,
      'admin_export_source',
      `Exported clean source ZIP (${fileCount} files, ${buffer.length} bytes)`,
      getClientIp(req),
    );
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="pharmacy-academy-source.zip"');
    res.setHeader('Cache-Control', 'no-store');
    res.send(buffer);
  } catch (err) {
    console.error('Source ZIP export failed:', err);
    res.status(500).json({ error: 'خطا در آماده‌سازی فایل ZIP سورس پروژه.' });
  }
});

// ==================== VITE / STATIC SERVING ====================

async function startServer() {
  if (process.env['NODE_ENV'] !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Pharmacy Technician Academy running on http://0.0.0.0:${PORT}`);
    void startTelegramPollingIfEnabled();
  });
}

void startServer();
