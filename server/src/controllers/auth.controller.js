import crypto from 'node:crypto';
import { promisify } from 'node:util';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { AUTH_COOKIE } from '../middleware/auth.middleware.js';
import { User } from '../models/user.model.js';

const scryptAsync = promisify(crypto.scrypt);
const OAUTH_STATE_COOKIE = 'orbit_oauth_state';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.isProd,
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await scryptAsync(password, salt, 64);
  return `${salt}:${derived.toString('hex')}`;
}

async function verifyPassword(password, stored) {
  const [salt, hashHex] = stored.split(':');
  if (!salt || !hashHex) return false;
  const derived = await scryptAsync(password, salt, 64);
  const expected = Buffer.from(hashHex, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

function toSafeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    provider: user.provider,
    avatar: user.avatar || undefined,
  };
}

function issueSession(res, user) {
  const token = jwt.sign({ sub: String(user._id), email: user.email }, env.jwtSecret, {
    expiresIn: '7d',
  });
  res.cookie(AUTH_COOKIE, token, COOKIE_OPTIONS);
}

function redirectError(res, code, provider) {
  const params = new URLSearchParams({ auth_error: code });
  if (provider) params.set('provider', provider);
  return res.redirect(`${env.clientUrl}/?${params.toString()}`);
}

const OAUTH_PROVIDERS = {
  google: {
    getConfig: () => env.google,
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scope: 'openid email profile',
    async fetchProfile(accessToken) {
      const res = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('Failed to load Google profile');
      const data = await res.json();
      if (!data.email || data.verified_email === false) {
        throw new Error('Verified Google email is required');
      }
      return {
        providerId: String(data.id),
        email: data.email.toLowerCase(),
        name: data.name || data.email.split('@')[0],
        avatar: data.picture,
      };
    },
  },
  github: {
    getConfig: () => env.github,
    authUrl: 'https://github.com/login/oauth/authorize',
    tokenUrl: 'https://github.com/login/oauth/access_token',
    scope: 'read:user user:email',
    async fetchProfile(accessToken) {
      const headers = {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'Orbit-App',
      };
      const userRes = await fetch('https://api.github.com/user', { headers });
      if (!userRes.ok) throw new Error('Failed to load GitHub profile');
      const user = await userRes.json();

      let email = user.email;
      if (!email) {
        const emailsRes = await fetch('https://api.github.com/user/emails', { headers });
        if (emailsRes.ok) {
          const emails = await emailsRes.json();
          const verified = emails.find((e) => e.primary && e.verified) || emails.find((e) => e.verified);
          email = verified?.email;
        }
      }
      if (!email) {
        throw new Error('Verified GitHub email is required');
      }

      return {
        providerId: String(user.id),
        email: email.toLowerCase(),
        name: user.name || user.login,
        avatar: user.avatar_url,
      };
    },
  },
};

export async function register(req, res) {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!name) return res.status(400).json({ message: 'Full name is required' });
  if (!EMAIL_RE.test(email)) return res.status(400).json({ message: 'Valid email is required' });
  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }

  const existing = await User.findOne({ email });
  if (existing) {
    return res.status(409).json({ message: 'An account with this email already exists' });
  }

  const passwordHash = await hashPassword(password);
  const user = await User.create({ name, email, passwordHash, provider: 'local' });
  issueSession(res, user);
  return res.status(201).json({ user: toSafeUser(user) });
}

export async function login(req, res) {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!EMAIL_RE.test(email) || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  if (!user.passwordHash) {
    return res.status(400).json({
      message: `This account uses ${user.provider} sign-in. Continue with ${user.provider} below.`,
    });
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  issueSession(res, user);
  return res.json({ user: toSafeUser(user) });
}

export function logout(_req, res) {
  res.clearCookie(AUTH_COOKIE, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProd,
  });
  return res.json({ ok: true });
}

export function me(req, res) {
  return res.json({ user: req.user ? toSafeUser(req.user) : null });
}

export function oauthRedirect(providerKey) {
  const provider = OAUTH_PROVIDERS[providerKey];
  return (_req, res) => {
    const { clientId, clientSecret } = provider.getConfig();
    if (!clientId || !clientSecret) {
      return redirectError(res, 'oauth_not_configured', providerKey);
    }

    const state = crypto.randomBytes(24).toString('hex');
    res.cookie(OAUTH_STATE_COOKIE, `${providerKey}:${state}`, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.isProd,
      maxAge: 10 * 60 * 1000,
    });

    const redirectUri = `${env.clientUrl}/api/auth/${providerKey}/callback`;
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      scope: provider.scope,
      state,
      ...(providerKey === 'google' ? { response_type: 'code', prompt: 'select_account' } : {}),
    });

    return res.redirect(`${provider.authUrl}?${params.toString()}`);
  };
}

export function oauthCallback(providerKey) {
  const provider = OAUTH_PROVIDERS[providerKey];
  return async (req, res) => {
    const cookieState = req.cookies?.[OAUTH_STATE_COOKIE] || '';
    res.clearCookie(OAUTH_STATE_COOKIE, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.isProd,
    });

    if (req.query.error) {
      return redirectError(res, 'oauth_denied', providerKey);
    }

    const code = String(req.query.code || '');
    const state = String(req.query.state || '');
    const expected = Buffer.from(cookieState);
    const actual = Buffer.from(`${providerKey}:${state}`);
    if (!code || !state || expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
      return redirectError(res, 'oauth_state_invalid', providerKey);
    }

    if (mongoose.connection.readyState !== 1) {
      return redirectError(res, 'db_unavailable', providerKey);
    }

    try {
      const { clientId, clientSecret } = provider.getConfig();
      const redirectUri = `${env.clientUrl}/api/auth/${providerKey}/callback`;
      const tokenRes = await fetch(provider.tokenUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          redirect_uri: redirectUri,
          ...(providerKey === 'google' ? { grant_type: 'authorization_code' } : {}),
        }),
      });

      const tokenData = await tokenRes.json();
      if (!tokenRes.ok || !tokenData.access_token) {
        return redirectError(res, 'oauth_failed', providerKey);
      }

      const profile = await provider.fetchProfile(tokenData.access_token);
      let user = await User.findOne({
        $or: [{ provider: providerKey, providerId: profile.providerId }, { email: profile.email }],
      });

      if (!user) {
        user = await User.create({
          name: profile.name,
          email: profile.email,
          provider: providerKey,
          providerId: profile.providerId,
          avatar: profile.avatar,
        });
      } else {
        if (!user.providerId) user.providerId = profile.providerId;
        if (!user.avatar && profile.avatar) user.avatar = profile.avatar;
        await user.save();
      }

      issueSession(res, user);
      return res.redirect(`${env.clientUrl}/`);
    } catch {
      return redirectError(res, 'oauth_failed', providerKey);
    }
  };
}
