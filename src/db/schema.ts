import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  fullName: text('full_name').notNull(),
  phone: text('phone').default(''),
  telegramUsername: text('telegram_username').default(''),
  telegramChatId: text('telegram_chat_id'),
  role: text('role').notNull().default('student'), // 'student' | 'admin'
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const courses = pgTable('courses', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  subtitle: text('subtitle').notNull(),
  category: text('category').notNull(), // 'pharmacology' | 'prescription' | 'technician' | 'bundle'
  description: text('description').notNull(),
  priceToman: integer('price_toman').notNull(),
  discountPercent: integer('discount_percent').notNull().default(0),
  priceStars: integer('price_stars').notNull().default(50),
  coverImage: text('cover_image').notNull(),
  instructor: text('instructor').notNull(),
  durationLabel: text('duration_label').notNull(),
  level: text('level').notNull().default('جامع'),
  syllabusJson: text('syllabus_json').notNull().default('[]'),
  isPublished: boolean('is_published').notNull().default(true),
  isFeatured: boolean('is_featured').notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const courseLessons = pgTable('course_lessons', {
  id: serial('id').primaryKey(),
  courseId: integer('course_id')
    .references(() => courses.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  lessonType: text('lesson_type').notNull().default('video'), // 'video' | 'pdf' | 'article'
  durationMinutes: integer('duration_minutes').notNull().default(15),
  contentUrl: text('content_url').notNull(),
  fileName: text('file_name'),
  summary: text('summary').notNull().default(''),
  isFreePreview: boolean('is_free_preview').notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderCode: text('order_code').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  totalToman: integer('total_toman').notNull(),
  totalStars: integer('total_stars').notNull(),
  status: text('status').notNull().default('pending'), // 'pending' | 'paid' | 'failed' | 'cancelled'
  paymentMethod: text('payment_method').notNull().default('telegram_stars'),
  telegramChargeId: text('telegram_charge_id').unique(),
  telegramUserId: text('telegram_user_id'),
  errorReason: text('error_reason'),
  paidAt: timestamp('paid_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  courseId: integer('course_id')
    .references(() => courses.id, { onDelete: 'cascade' })
    .notNull(),
  priceToman: integer('price_toman').notNull(),
  priceStars: integer('price_stars').notNull(),
});

export const enrollments = pgTable(
  'enrollments',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    courseId: integer('course_id')
      .references(() => courses.id, { onDelete: 'cascade' })
      .notNull(),
    orderId: integer('order_id').references(() => orders.id, { onDelete: 'set null' }),
    activatedAt: timestamp('activated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('enrollments_user_course_unique').on(table.userId, table.courseId)],
);

export const exams = pgTable('exams', {
  id: serial('id').primaryKey(),
  courseId: integer('course_id').references(() => courses.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  description: text('description').notNull(),
  durationMinutes: integer('duration_minutes').notNull().default(20),
  passingScore: integer('passing_score').notNull().default(70),
  allowRetake: boolean('allow_retake').notNull().default(true),
  maxAttempts: integer('max_attempts').notNull().default(3),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const examQuestions = pgTable('exam_questions', {
  id: serial('id').primaryKey(),
  examId: integer('exam_id')
    .references(() => exams.id, { onDelete: 'cascade' })
    .notNull(),
  questionText: text('question_text').notNull(),
  optionsJson: text('options_json').notNull(), // JSON array of 4 strings
  correctIndex: integer('correct_index').notNull(),
  explanation: text('explanation').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const examAttempts = pgTable('exam_attempts', {
  id: serial('id').primaryKey(),
  examId: integer('exam_id')
    .references(() => exams.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  answersJson: text('answers_json').notNull(),
  scorePercent: integer('score_percent').notNull(),
  passed: boolean('passed').notNull(),
  completedAt: timestamp('completed_at').defaultNow().notNull(),
});

export const certificates = pgTable('certificates', {
  id: serial('id').primaryKey(),
  certificateCode: text('certificate_code').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  courseId: integer('course_id').references(() => courses.id, { onDelete: 'set null' }),
  examId: integer('exam_id').references(() => exams.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  scorePercent: integer('score_percent').notNull(),
  issuedAt: timestamp('issued_at').defaultNow().notNull(),
});

export const pharmacologyDrugs = pgTable('pharmacology_drugs', {
  id: serial('id').primaryKey(),
  drugGroup: text('drug_group').notNull(),
  genericName: text('generic_name').notNull(),
  brandNames: text('brand_names').notNull(),
  dosageForms: text('dosage_forms').notNull(),
  educationalUses: text('educational_uses').notNull(),
  keyNotes: text('key_notes').notNull(),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const prescriptionCases = pgTable('prescription_cases', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  specialty: text('specialty').notNull(),
  difficulty: text('difficulty').notNull().default('متوسط'),
  prescriptionLinesJson: text('prescription_lines_json').notNull(),
  abbreviationsUsed: text('abbreviations_used').notNull(),
  explanation: text('explanation').notNull(),
  quizPrompt: text('quiz_prompt').notNull(),
  quizOptionsJson: text('quiz_options_json').notNull(),
  correctOptionIndex: integer('correct_option_index').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const technicianModules = pgTable('technician_modules', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  sectionKey: text('section_key').notNull(),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  keyPointsJson: text('key_points_json').notNull(),
  checklistJson: text('checklist_json').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const supportMessages = pgTable('support_messages', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  senderName: text('sender_name').notNull(),
  senderEmail: text('sender_email').notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  adminReply: text('admin_reply'),
  status: text('status').notNull().default('open'), // 'open' | 'replied' | 'closed'
  createdAt: timestamp('created_at').defaultNow().notNull(),
  repliedAt: timestamp('replied_at'),
});

export const announcements = pgTable('announcements', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  audience: text('audience').notNull().default('all'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const siteSettings = pgTable('site_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUserId: integer('actor_user_id'),
  eventType: text('event_type').notNull(),
  details: text('details').notNull(),
  ipAddress: text('ip_address'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  orders: many(orders),
  enrollments: many(enrollments),
  examAttempts: many(examAttempts),
  certificates: many(certificates),
}));

export const coursesRelations = relations(courses, ({ many }) => ({
  lessons: many(courseLessons),
  enrollments: many(enrollments),
  exams: many(exams),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  items: many(orderItems),
}));

export const examsRelations = relations(exams, ({ one, many }) => ({
  course: one(courses, {
    fields: [exams.courseId],
    references: [courses.id],
  }),
  questions: many(examQuestions),
  attempts: many(examAttempts),
}));
