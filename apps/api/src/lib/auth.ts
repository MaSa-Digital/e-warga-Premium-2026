import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const JWT_SECRET = process.env.JWT_SECRET || 'ewarga-dev-secret';

export type AuthUser = {
  id: string;
  username: string;
  name: string;
  role: string;
  email?: string | null;
  residentId?: string | null;
  noKK?: string | null;
  allowedMenus: string[];
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  tenantPlanId?: string;
  tenantPlanCode?: string;
  tenantPlanName?: string;
  tenantPlanMenuKeys: string[];
};

export function signToken(user: AuthUser): string {
  return jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): AuthUser {
  return jwt.verify(token, JWT_SECRET) as AuthUser;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function toPublicUser(
  user: {
    id: string;
    username: string;
    email?: string | null;
    role: string;
    allowedMenus: unknown;
    name: string;
    residentId?: string | null;
    noKK?: string | null;
    tenantId: string;
  },
  tenant: { slug: string; name: string; planId?: string },
  plan?: { code?: string; name?: string; menuKeys?: unknown } | null
): AuthUser {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    allowedMenus: Array.isArray(user.allowedMenus) ? (user.allowedMenus as string[]) : [],
    name: user.name,
    residentId: user.residentId,
    noKK: user.noKK,
    tenantId: user.tenantId,
    tenantSlug: tenant.slug,
    tenantName: tenant.name,
    tenantPlanId: tenant.planId,
    tenantPlanCode: plan?.code || 'starter',
    tenantPlanName: plan?.name || 'Starter',
    tenantPlanMenuKeys: Array.isArray(plan?.menuKeys) ? (plan!.menuKeys as string[]) : [],
  };
}
