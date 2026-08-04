import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { authService } from '../src/features/auth/auth.service.js';
import { generateToken, hashToken } from '../src/utils/crypto.js';
import User from '../src/models/user.model.js';

let mongoServer;

const validUser = {
  name: 'Test Student',
  email: 'student@example.com',
  password: 'Password123',
  role: 'student',
};

const extractCookies = (res) => {
  const cookies = {};
  for (const line of res.headers['set-cookie'] || []) {
    const [pair] = line.split(';');
    const idx = pair.indexOf('=');
    const name = pair.slice(0, idx).trim();
    const value = pair.slice(idx + 1).trim();
    cookies[name] = value;
  }
  return cookies;
};

const cookieHeader = (cookies) =>
  Object.entries(cookies)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await connectDB(mongoServer.getUri('lms-test'));
});

afterAll(async () => {
  await disconnectDB();
  await mongoServer.stop();
});

beforeEach(async () => {
  await User.deleteMany({});
});

describe('POST /api/auth/register', () => {
  it('creates a user, returns a safe payload and sets auth cookies', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('student@example.com');
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.body.data.user.isVerified).toBe(false);

    const cookies = extractCookies(res);
    expect(cookies.accessToken).toBeDefined();
    expect(cookies.refreshToken).toBeDefined();

    const saved = await User.findOne({ email: 'student@example.com' }).select('+password');
    expect(saved).not.toBeNull();
    expect(saved.password).not.toBe('Password123');
  });

  it('rejects duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app).post('/api/auth/register').send(validUser);
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('rejects invalid payload with 400 and field errors', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'not-an-email', password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  it('rejects a weak password that has no digit', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, password: 'onlyletters' });
    expect(res.status).toBe(400);
  });

  it('rejects self-service instructor registration', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, role: 'instructor' });
    expect(res.status).toBe(400);
    expect(await User.countDocuments({ role: 'instructor' })).toBe(0);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await authService.register(validUser);
  });

  it('logs in and returns auth cookies', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: validUser.password });

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(validUser.email);
    const cookies = extractCookies(res);
    expect(cookies.accessToken).toBeDefined();
    expect(cookies.refreshToken).toBeDefined();
  });

  it('rejects wrong password with 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'WrongPass1' });
    expect(res.status).toBe(401);
  });

  it('rejects unknown email with 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'Password123' });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the authenticated user from cookies', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);
    const cookies = extractCookies(reg);

    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', cookieHeader(cookies));

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(validUser.email);
    expect(res.body.data.user.role).toBe('student');
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('returns 401 with an invalid token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', 'accessToken=not-a-real-jwt');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/auth/refresh', () => {
  it('rotates access and refresh tokens', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);
    const cookies = extractCookies(reg);

    const res = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', cookieHeader({ refreshToken: cookies.refreshToken }));

    expect(res.status).toBe(200);
    const nextCookies = extractCookies(res);
    expect(nextCookies.accessToken).toBeDefined();
    expect(nextCookies.refreshToken).toBeDefined();
    expect(nextCookies.refreshToken).not.toBe(cookies.refreshToken);
  });

  it('returns 401 when the refresh token is missing', async () => {
    const res = await request(app).post('/api/auth/refresh');
    expect(res.status).toBe(401);
  });

  it('returns 401 when the refresh token is invalid', async () => {
    const res = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', 'refreshToken=garbage');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/auth/logout', () => {
  it('revokes the refresh token so it can no longer be used', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);
    const cookies = extractCookies(reg);

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', cookieHeader({ refreshToken: cookies.refreshToken }));

    expect(logoutRes.status).toBe(200);

    const refreshRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', cookieHeader({ refreshToken: cookies.refreshToken }));

    expect(refreshRes.status).toBe(401);
  });
});

describe('POST /api/auth/verify-email', () => {
  it('verifies the user when the token is valid', async () => {
    const { user } = await authService.register(validUser);

    const token = generateToken();
    await authRepositoryUpdateVerificationToken(user.id, token);

    const res = await request(app)
      .post('/api/auth/verify-email')
      .send({ token, email: validUser.email });

    expect(res.status).toBe(200);
    expect(res.body.data.user.isVerified).toBe(true);

    const fresh = await User.findById(user.id);
    expect(fresh.isVerified).toBe(true);
  });

  it('rejects an expired token with 400', async () => {
    const { user } = await authService.register(validUser);

    const token = generateToken();
    await User.findByIdAndUpdate(user.id, {
      emailVerificationToken: hashToken(token),
      emailVerificationTokenExpires: new Date(Date.now() - 1000),
    });

    const res = await request(app)
      .post('/api/auth/verify-email')
      .send({ token, email: validUser.email });

    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/forgot-password + reset-password', () => {
  it('issues a reset token and allows a password reset', async () => {
    await authService.register(validUser);

    const { sent, token } = await authService.forgotPassword({ email: validUser.email });
    expect(sent).toBe(true);
    expect(token).toBeDefined();

    const res = await request(app)
      .post('/api/auth/reset-password')
      .send({ token, email: validUser.email, password: 'NewPassword456', confirmPassword: 'NewPassword456' });

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(validUser.email);

    const loginNew = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'NewPassword456' });
    expect(loginNew.status).toBe(200);

    const loginOld = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: validUser.password });
    expect(loginOld.status).toBe(401);
  });

  it('rejects an invalid reset token with 400', async () => {
    await authService.register(validUser);
    const res = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: 'bogus', email: validUser.email, password: 'NewPassword456', confirmPassword: 'NewPassword456' });
    expect(res.status).toBe(400);
  });

  it('does not reveal whether an email exists', async () => {
    const res = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'missing@example.com' });
    expect(res.status).toBe(200);
    expect(res.body.message).toContain('If an account exists');
  });
});

describe('PATCH /api/auth/password (change password)', () => {
  it('changes the password and issues fresh tokens', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);
    const cookies = extractCookies(reg);

    const res = await request(app)
      .patch('/api/auth/password')
      .set('Cookie', cookieHeader(cookies))
      .send({ currentPassword: validUser.password, newPassword: 'ChangedPass789', confirmPassword: 'ChangedPass789' });

    expect(res.status).toBe(200);

    const oldLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: validUser.password });
    expect(oldLogin.status).toBe(401);
  });

  it('rejects a wrong current password with 400', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);
    const cookies = extractCookies(reg);

    const res = await request(app)
      .patch('/api/auth/password')
      .set('Cookie', cookieHeader(cookies))
      .send({ currentPassword: 'WrongPass1', newPassword: 'ChangedPass789', confirmPassword: 'ChangedPass789' });

    expect(res.status).toBe(400);
  });
});

describe('PATCH /api/auth/profile', () => {
  it('updates the profile name', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);
    const cookies = extractCookies(reg);

    const res = await request(app)
      .patch('/api/auth/profile')
      .set('Cookie', cookieHeader(cookies))
      .send({ name: 'Renamed Student' });

    expect(res.status).toBe(200);
    expect(res.body.data.user.name).toBe('Renamed Student');
  });
});

describe('POST /api/auth/become-instructor', () => {
  it('promotes the user to instructor with pending approval', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);
    const cookies = extractCookies(reg);

    const res = await request(app)
      .post('/api/auth/become-instructor')
      .set('Cookie', cookieHeader(cookies));

    expect(res.status).toBe(200);
    expect(res.body.data.user.role).toBe('instructor');
    expect(res.body.data.user.isInstructorApproved).toBe(false);
  });
});

describe('Security & edge cases', () => {
  it('rejects unknown routes with 404 JSON', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('reports health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('rejects a JSON-injection attempt in an email field', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'NoSQL', email: '{"$ne": null}', password: 'Password123' });
    expect(res.status).toBe(400);
  });
});

const authRepositoryUpdateVerificationToken = async (userId, token) => {
  await User.findByIdAndUpdate(userId, {
    emailVerificationToken: hashToken(token),
    emailVerificationTokenExpires: new Date(Date.now() + 60 * 60 * 1000),
  });
};
