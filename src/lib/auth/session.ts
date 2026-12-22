import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE = 'loom_planner_session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

const SESSION_VERSION = 'v1';

export function getConfiguredPin(): string | null {
  const pin = process.env.LOOM_PLANNER_PIN;
  if (typeof pin !== 'string' || pin.length === 0) {
    return null;
  }
  return pin;
}

export function getSessionSecret(): string | null {
  const dedicated = process.env.LOOM_PLANNER_SESSION_SECRET;
  if (typeof dedicated === 'string' && dedicated.length > 0) {
    return dedicated;
  }
  return getConfiguredPin();
}

export function isPinConfigured(): boolean {
  return getConfiguredPin() !== null && getSessionSecret() !== null;
}

function hmac(secret: string, value: string): Buffer {
  return createHmac('sha256', secret).update(value).digest();
}

function safeEqual(secret: string, left: string, right: string): boolean {
  const leftDigest = hmac(secret, left);
  const rightDigest = hmac(secret, right);
  return timingSafeEqual(leftDigest, rightDigest);
}

export function verifyPin(candidate: string): boolean {
  const expected = getConfiguredPin();
  const secret = getSessionSecret();
  if (!expected || !secret) {
    return false;
  }
  return safeEqual(secret, candidate, expected);
}

export function createSessionToken(): string | null {
  const secret = getSessionSecret();
  if (!secret) {
    return null;
  }

  const issuedAt = Date.now().toString();
  const nonce = randomBytes(16).toString('hex');
  const payload = `${SESSION_VERSION}.${issuedAt}.${nonce}`;
  const signature = hmac(secret, payload).toString('base64url');
  return `${payload}.${signature}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  const secret = getSessionSecret();
  if (!secret || !token) {
    return false;
  }

  const parts = token.split('.');
  if (parts.length !== 4) {
    return false;
  }

  const [version, issuedAt, nonce, signature] = parts;
  if (version !== SESSION_VERSION || !issuedAt || !nonce || !signature) {
    return false;
  }

  const issuedAtMs = Number(issuedAt);
  if (!Number.isFinite(issuedAtMs)) {
    return false;
  }

  const ageMs = Date.now() - issuedAtMs;
  if (ageMs < 0 || ageMs > SESSION_MAX_AGE_SECONDS * 1000) {
    return false;
  }

  const payload = `${version}.${issuedAt}.${nonce}`;
  const expected = hmac(secret, payload).toString('base64url');
  return safeEqual(secret, signature, expected);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}
