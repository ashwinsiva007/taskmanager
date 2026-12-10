import jwt from 'jsonwebtoken';

const DEFAULT_DEV_SECRET = 'taskflow-dev-secret-change-in-production';
export const AUTH_COOKIE_NAME = 'taskflow_token';

export function getJwtSecret() {
  return process.env.JWT_SECRET || DEFAULT_DEV_SECRET;
}

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

export function verifyAuthToken(token) {
  return jwt.verify(token, getJwtSecret());
}

/**
 * Extracts JWT from httpOnly cookie or Authorization: Bearer header.
 */
export function extractTokenFromRequest(req) {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  if (cookieToken) {
    return cookieToken;
  }

  const authHeader = req.headers?.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  return null;
}

/**
 * Middleware that verifies the JWT and ensures the user still exists in SQLite.
 */
export function createAuthMiddleware(db) {
  const findUserStmt = db.prepare(
    'SELECT id, name, email, role, avatar_color, created_at FROM users WHERE id = ?'
  );
  const findUserByEmailStmt = db.prepare(
    'SELECT id, name, email, role, avatar_color, created_at FROM users WHERE lower(email) = lower(?)'
  );
  const rehydrateUserStmt = db.prepare(`
    INSERT OR IGNORE INTO users (id, name, email, password_hash, role, avatar_color)
    VALUES (?, ?, ?, '!serverless-jwt-session', ?, '#6366f1')
  `);

  return function requireAuth(req, res, next) {
    const token = extractTokenFromRequest(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    try {
      const payload = verifyAuthToken(token);
      let user = findUserStmt.get(Number(payload.sub));

      // On ephemeral serverless instances (e.g. Vercel /tmp), re-hydrate the
      // verified JWT user record if a cold start created a fresh database file.
      if (!user && process.env.VERCEL && payload.email && payload.name) {
        rehydrateUserStmt.run(
          Number(payload.sub),
          String(payload.name),
          String(payload.email),
          String(payload.role || 'user')
        );
        user =
          findUserStmt.get(Number(payload.sub)) ||
          findUserByEmailStmt.get(String(payload.email));
      }

      if (!user) {
        return res.status(401).json({ error: 'Session is no longer valid' });
      }
      req.user = user;
      return next();
    } catch {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
  };
}

export function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
  });
}
