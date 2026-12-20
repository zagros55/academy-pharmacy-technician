import { auth } from './firebase.ts';

// Custom session token stored strictly in React/JS memory (never in localStorage/sessionStorage)
let inMemorySessionToken: string | null = null;

export function setInMemoryAuthToken(token: string | null) {
  inMemorySessionToken = token;
}

export async function getActiveBearerToken(): Promise<string | null> {
  if (inMemorySessionToken) {
    return inMemorySessionToken;
  }
  await auth.authStateReady();
  const fbUser = auth.currentUser;
  if (fbUser) {
    return await fbUser.getIdToken();
  }
  return null;
}

export async function apiFetch<T = unknown>(
  url: string,
  options: RequestInit = {},
  requireToken = false,
): Promise<T> {
  const headers = new Headers(options.headers);
  const token = await getActiveBearerToken();

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  } else if (requireToken) {
    throw new Error('ابتدا وارد حساب کاربری خود شوید.');
  }

  if (typeof options.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    const errMsg = (data && typeof data.error === 'string' && data.error) || 'خطا در ارتباط با سرور';
    throw new Error(errMsg);
  }

  return data as T;
}

export async function downloadProtectedLesson(lessonId: number, fileName: string): Promise<void> {
  const headers = new Headers();
  const token = await getActiveBearerToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(`/api/lessons/${lessonId}/download`, { headers });
  if (!res.ok) {
    const errJson = await res.json().catch(() => null);
    throw new Error(errJson?.error || 'امکان دانلود فایل وجود ندارد.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName || `lesson-${lessonId}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export async function downloadProjectSourceZip(): Promise<void> {
  const headers = new Headers();
  const token = await getActiveBearerToken();
  if (!token) {
    throw new Error('ابتدا با حساب مدیر وارد شوید.');
  }
  headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch('/api/admin/export-source', { headers });
  if (!res.ok) {
    const errJson = await res.json().catch(() => null);
    throw new Error(errJson?.error || 'امکان دریافت فایل ZIP سورس وجود ندارد.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'pharmacy-academy-source.zip';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function formatToman(amount: number): string {
  return `${Math.round(amount).toLocaleString('fa-IR')} تومان`;
}

export function getCategoryLabel(category: string): string {
  switch (category) {
    case 'pharmacology':
      return 'داروشناسی';
    case 'prescription':
      return 'نسخه‌خوانی';
    case 'technician':
      return 'مهارت‌های تکنسین';
    case 'bundle':
      return 'بسته جامع و OTC';
    default:
      return 'دوره تخصصی';
  }
}
