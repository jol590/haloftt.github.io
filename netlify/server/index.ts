import { randomInt } from 'node:crypto';
import type { Config, Context } from '@netlify/server';
import { and, eq, inArray, lt, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/netlify-db';
import { admins, reports } from '../../db/schema.js';

export const config: Config = { path: '/api/halo' };
const db = drizzle({ schema: { admins, reports } });
const username = 'adkesmah';
const sessionCookie = '__Host-halo-admin';
const categories = ['akademik', 'ukt', 'fasilitas', 'non'];
const trackFields = { id: reports.id, cat: reports.cat, step: reports.step, rating: reports.rating, ts: reports.ts, anon: reports.anon };
const ticketFormat = /^FTT-\d{4}-\d{12}$/;

type IdentityUser = { id?: string; email?: string; app_metadata?: { roles?: string[] } };
type Input = Record<string, unknown>;

function result(data: unknown = null, cookie?: string) {
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  if (cookie) headers.set('Set-Cookie', cookie);
  return Response.json({ ok: true, d: data }, { headers });
}

function logout() {
  const response = result(null, sessionHeader('', 0));
  for (const name of ['nf_jwt', 'nf_refresh']) {
    response.headers.append('Set-Cookie', `${name}=; Max-Age=0; Path=/; Secure; SameSite=Lax`);
  }
  return response;
}

function error(err: string, status: number) {
  return Response.json({ ok: false, err }, { status, headers: { 'Cache-Control': 'no-store' } });
}

function sessionHeader(token: string, maxAge: number) {
  return `${sessionCookie}=${token}; Max-Age=${maxAge}; Path=/; Secure; HttpOnly; SameSite=Lax`;
}

function identityRequest(context: Context, path: string, init?: RequestInit) {
  const url = new URL(`/.netlify/identity/${path}`, context.site.url);
  url.protocol = 'https:';
  return fetch(url, {
    ...init, redirect: 'error', signal: AbortSignal.timeout(5000),
  });
}

function isAdmin(user: IdentityUser | null): user is Required<Pick<IdentityUser, 'id' | 'email'>> & IdentityUser {
  return Boolean(user?.id && user.email && Array.isArray(user.app_metadata?.roles) && user.app_metadata.roles.includes('admin'));
}

async function identityUser(context: Context, token?: string) {
  if (!token || !/^[\w.-]+$/.test(token)) return null;
  const response = await identityRequest(context, 'user', { headers: { Authorization: `Bearer ${token}` } });
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) throw new Error('Identity unavailable');
  return await response.json() as IdentityUser;
}

async function binding() {
  const [account] = await db.select().from(admins).where(eq(admins.username, username));
  return account;
}

async function login(context: Context, input: Input) {
  const password = input.p;
  if (typeof input.u !== 'string' || input.u.trim().toLowerCase() !== username ||
      typeof password !== 'string' || !password || password.length > 256) return error('login', 401);
  const account = await binding();
  if (!account) return error('aktivasi', 409);
  const response = await identityRequest(context, 'token', {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'password', username: account.email, password }),
  });
  if (response.status === 429) return error('terkunci', 429);
  if (response.status >= 400 && response.status < 500) return error('login', 401);
  if (!response.ok) return error('galat', 503);
  const token = await response.json();
  const user = await identityUser(context, token.access_token);
  if (!isAdmin(user) || user.id !== account.identityId) return error('login', 401);
  const maxAge = Number.isSafeInteger(token.expires_in) && token.expires_in > 0 ? Math.min(token.expires_in, 3600) : 3600;
  return result({ u: username }, sessionHeader(token.access_token, maxAge));
}

async function currentAdmin(context: Context, canBind = false) {
  const token = context.cookies.get(sessionCookie) ?? (canBind ? context.cookies.get('nf_jwt') : undefined);
  const user = await identityUser(context, token);
  if (!isAdmin(user)) return null;
  if (canBind) {
    await db.insert(admins).values({ username, identityId: user.id, email: user.email }).onConflictDoNothing();
    await db.update(admins).set({ email: user.email }).where(and(eq(admins.username, username), eq(admins.identityId, user.id)));
  }
  return (await binding())?.identityId === user.id ? token : null;
}

function text(value: unknown, min: number, max: number) {
  if (typeof value !== 'string') return null;
  const clean = value.trim();
  return clean.length >= min && clean.length <= max ? clean : null;
}

async function submit(input: Input) {
  const { cat, anon } = input;
  const title = text(input.title, 5, 150);
  const desc = text(input.desc, 20, 3000);
  const name = anon === true ? '' : text(input.name, 1, 150);
  const nim = anon === true ? '' : text(input.nim, 5, 50);
  if (typeof cat !== 'string' || !categories.includes(cat) || typeof anon !== 'boolean' || !title || !desc || name === null || nim === null) {
    return error('input', 400);
  }
  if (!(await binding())) return error('layanan', 503);
  const now = new Date();
  const year = new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Jakarta' }).format(now);
  for (let attempt = 0; attempt < 3; attempt++) {
    const id = `FTT-${year}-${randomInt(100_000_000_000, 1_000_000_000_000)}`;
    const [created] = await db.insert(reports).values({ id, cat, anon, title, desc, name, nim, ts: { 0: now.toISOString() } })
      .onConflictDoNothing().returning({ id: reports.id });
    if (created) return result(created);
  }
  return error('galat', 503);
}

function isTicket(value: unknown): value is string {
  return typeof value === 'string' && ticketFormat.test(value);
}

export default async function handler(request: Request, context: Context) {
  if (request.method !== 'POST') return error('metode', 405);
  if (request.headers.get('Origin') !== new URL(request.url).origin) return error('asal', 403);
  if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) return error('input', 415);
  let input: Input;
  try {
    const body = await request.text();
    if (body.length > 65_536) return error('input', 413);
    input = JSON.parse(body);
    if (!input || typeof input !== 'object' || Array.isArray(input)) return error('input', 400);
  } catch {
    return error('input', 400);
  }

  try {
    switch (input.a) {
      case 'login': return await login(context, input);
      case 'logout': return logout();
      case 'session': {
        const token = await currentAdmin(context, true);
        if (!token) return result();
        return result({ u: username }, context.cookies.get(sessionCookie) ? undefined : sessionHeader(token, 3600));
      }
      case 'stats': {
        const [stats] = await db.select({
          total: sql<number>`count(*)::int`,
          done: sql<number>`(count(*) filter (where ${reports.step} = 3))::int`,
          resp: sql<number | null>`(avg(extract(epoch from ((${reports.ts} ->> '1')::timestamptz - (${reports.ts} ->> '0')::timestamptz))) / 3600)::double precision`,
          sat: sql<number | null>`(round((avg(${reports.rating}) filter (where ${reports.rating} > 0)) * 20))::int`,
        }).from(reports);
        return result(stats);
      }
      case 'submit': return await submit(input);
      case 'track': {
        if (!isTicket(input.id)) return result(null);
        const [ticket] = await db.select(trackFields).from(reports).where(eq(reports.id, input.id));
        return result(ticket ?? null);
      }
      case 'rate': {
        if (!isTicket(input.id) || typeof input.s !== 'number' || ![1, 2, 3, 4, 5].includes(input.s)) return error('input', 400);
        await db.update(reports).set({ rating: input.s }).where(and(eq(reports.id, input.id), eq(reports.step, 3), eq(reports.rating, 0)));
        return result();
      }
    }

    if (!['all', 'adv', 'del'].includes(String(input.a))) return error('input', 400);
    if (!await currentAdmin(context)) return error('sesi', 401);
    if (input.a === 'all') return result(await db.select().from(reports).orderBy(sql`${reports.ts} ->> '0'`));
    if (input.a === 'adv') {
      if (!isTicket(input.id)) return error('input', 400);
      await db.update(reports).set({
        step: sql`${reports.step} + 1`,
        ts: sql`${reports.ts} || jsonb_build_object((${reports.step} + 1)::text, ${new Date().toISOString()}::text)`,
      }).where(and(eq(reports.id, input.id), lt(reports.step, 3)));
      return result();
    }
    if (!Array.isArray(input.ids) || !input.ids.length || input.ids.length > 2000 || !input.ids.every(isTicket)) return error('input', 400);
    await db.delete(reports).where(inArray(reports.id, input.ids));
    return result();
  } catch {
    return error('galat', 503);
  }
}
