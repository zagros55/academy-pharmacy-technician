import type { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifySessionToken } from './security.ts';

export interface DbUser {
  id: number;
  uid: string | null;
  email: string;
  fullName: string;
  phone: string | null;
  telegramUsername: string | null;
  telegramChatId: string | null;
  role: string;
  isActive: boolean;
  createdAt: Date;
}

export interface AuthRequest extends Request {
  dbUser?: DbUser;
}

const INITIAL_ADMIN_EMAIL = 'farhadfaraji38@gmail.com';

async function resolveUserFromToken(token: string): Promise<DbUser | null> {
  // 1. Check server-signed session token
  if (token.startsWith('acad.')) {
    const payload = verifySessionToken(token);
    if (!payload) return null;
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.id, payload.userId))
      .limit(1);
    const found = rows[0];
    if (!found || !found.isActive) return null;
    return found;
  }

  // 2. Verify Firebase ID Token
  const decoded = await adminAuth.verifyIdToken(token);
  const email = (decoded.email || `${decoded.uid}@firebase.local`).toLowerCase();
  const displayName = decoded.name || email.split('@')[0] || 'کاربر آکادمی';
  const defaultRole = email === INITIAL_ADMIN_EMAIL ? 'admin' : 'student';

  const existingByUid = await db
    .select()
    .from(users)
    .where(eq(users.uid, decoded.uid))
    .limit(1);

  if (existingByUid[0]) {
    if (!existingByUid[0].isActive) return null;
    return existingByUid[0];
  }

  // Check if user exists by email (link UID atomically)
  const existingByEmail = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existingByEmail[0]) {
    const updated = await db
      .update(users)
      .set({
        uid: decoded.uid,
        role: email === INITIAL_ADMIN_EMAIL ? 'admin' : existingByEmail[0].role,
      })
      .where(eq(users.id, existingByEmail[0].id))
      .returning();
    return updated[0] && updated[0].isActive ? updated[0] : null;
  }

  const inserted = await db
    .insert(users)
    .values({
      uid: decoded.uid,
      email,
      fullName: displayName,
      role: defaultRole,
      isActive: true,
    })
    .onConflictDoUpdate({
      target: users.email,
      set: { uid: decoded.uid },
    })
    .returning();

  return inserted[0] || null;
}

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) {
      try {
        const user = await resolveUserFromToken(token);
        if (user) req.dbUser = user;
      } catch {
        // Ignore invalid optional token
      }
    }
  }
  next();
};

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'برای دسترسی به این بخش باید وارد حساب کاربری شوید.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'توکن احراز هویت نامعتبر است.' });
    return;
  }

  try {
    const user = await resolveUserFromToken(token);
    if (!user) {
      res.status(401).json({ error: 'نشست کاربری معتبر نیست یا حساب غیرفعال شده است.' });
      return;
    }
    req.dbUser = user;
    next();
  } catch (err) {
    console.error('Auth verification failed:', err);
    res.status(401).json({ error: 'احراز هویت با خطا مواجه شد. لطفاً دوباره وارد شوید.' });
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  await requireAuth(req, res, () => {
    if (!req.dbUser || req.dbUser.role !== 'admin') {
      res.status(403).json({ error: 'دسترسی غیرمجاز: این بخش مخصوص مدیران آکادمی است.' });
      return;
    }
    next();
  });
};
