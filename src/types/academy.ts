export type PageRoute =
  | 'home'
  | 'pharmacology'
  | 'prescriptions'
  | 'technician'
  | 'store'
  | 'course-detail'
  | 'about'
  | 'auth'
  | 'student'
  | 'admin';

export interface UserProfile {
  id: number;
  email: string;
  fullName: string;
  phone: string;
  telegramUsername: string;
  telegramChatId: string;
  role: 'student' | 'admin' | string;
  isActive: boolean;
  createdAt?: string;
}

export interface CourseItem {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  category: 'pharmacology' | 'prescription' | 'technician' | 'bundle' | string;
  description: string;
  priceToman: number;
  discountPercent: number;
  finalPriceToman: number;
  priceStars: number;
  coverImage: string;
  instructor: string;
  durationLabel: string;
  level: string;
  syllabus: string[];
  isPublished: boolean;
  isFeatured: boolean;
}

export interface LessonItem {
  id: number;
  courseId: number;
  title: string;
  lessonType: 'video' | 'pdf' | 'article' | string;
  durationMinutes: number;
  summary: string;
  fileName: string | null;
  isFreePreview: boolean;
  sortOrder: number;
  contentUrl: string | null;
}

export interface PharmacologyDrug {
  id: number;
  drugGroup: string;
  genericName: string;
  brandNames: string;
  dosageForms: string;
  educationalUses: string;
  keyNotes: string;
}

export interface PrescriptionLine {
  drug: string;
  qty: string;
  sig: string;
}

export interface PrescriptionCase {
  id: number;
  title: string;
  specialty: string;
  difficulty: string;
  lines: PrescriptionLine[];
  abbreviationsUsed: string;
  explanation: string;
  quizPrompt: string;
  quizOptions: string[];
  correctOptionIndex: number;
}

export interface TechnicianModule {
  id: number;
  slug: string;
  sectionKey: string;
  title: string;
  summary: string;
  keyPoints: string[];
  checklist: string[];
}

export interface AnnouncementItem {
  id: number;
  title: string;
  body: string;
  createdAt: string;
}

export interface OrderRecord {
  id: number;
  orderCode: string;
  totalToman: number;
  totalStars: number;
  status: 'pending' | 'paid' | 'failed' | 'cancelled' | string;
  paymentMethod: string;
  telegramChargeId: string | null;
  telegramDeepLink?: string;
  paidAt: string | null;
  createdAt: string;
  items?: Array<{
    courseId: number;
    title: string;
    priceToman: number;
    priceStars: number;
  }>;
}

export interface ExamSummary {
  id: number;
  courseId: number | null;
  title: string;
  description: string;
  durationMinutes: number;
  passingScore: number;
  allowRetake: boolean;
  maxAttempts: number;
  questionCount: number;
  attemptsUsed: number;
}

export interface ExamAttemptRecord {
  id: number;
  examId: number;
  scorePercent: number;
  passed: boolean;
  completedAt: string;
}

export interface CertificateRecord {
  id: number;
  certificateCode: string;
  title: string;
  scorePercent: number;
  issuedAt: string;
}

export interface SupportMessageRecord {
  id: number;
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
  adminReply: string | null;
  status: string;
  createdAt: string;
}

export interface AcademyBootstrapData {
  settings: Record<string, string>;
  courses: CourseItem[];
  drugs: PharmacologyDrug[];
  prescriptions: PrescriptionCase[];
  technicianModules: TechnicianModule[];
  announcements: AnnouncementItem[];
  stats: {
    coursesCount: number;
    drugsCount: number;
    prescriptionsCount: number;
    examsCount: number;
    questionsCount: number;
  };
  enrolledCourseIds: number[];
}
