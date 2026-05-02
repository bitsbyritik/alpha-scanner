import { Redis } from '@upstash/redis';

let _client: Redis | null = null;

function client(): Redis | null {
  if (_client) return _client;
  const url   = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) _client = new Redis({ url, token });
  return _client;
}

export async function rGet<T>(key: string): Promise<T | null> {
  try { return await client()?.get<T>(key) ?? null; }
  catch { return null; }
}

export async function rSet(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  try { await client()?.set(key, value, { ex: ttlSeconds }); }
  catch { /* non-fatal — app still works without Redis */ }
}
