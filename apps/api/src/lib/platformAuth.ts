import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.PLATFORM_JWT_SECRET || process.env.JWT_SECRET || 'ewarga-dev-secret';

export type PlatformAuthUser = {
  scope: 'platform';
  id: string;
  username: string;
  name: string;
};

export function signPlatformToken(admin: Omit<PlatformAuthUser, 'scope'>): string {
  return jwt.sign({ ...admin, scope: 'platform' }, JWT_SECRET, { expiresIn: '12h' });
}

export function verifyPlatformToken(token: string): PlatformAuthUser {
  const decoded = jwt.verify(token, JWT_SECRET) as PlatformAuthUser;
  if (decoded.scope !== 'platform') {
    throw new Error('Invalid token scope');
  }
  return decoded;
}
