import { NextRequest } from 'next/server';
import { rGet, rSet } from '@/app/lib/redis';

const BIRDEYE_BASE = 'https://public-api.birdeye.so';

const _cache = new Map<string, { payload: unknown; ts: number }>();
const _inflight = new Map<string, Promise<unknown>>();
const CACHE_TTL = 300_000; // 5 min — price history doesn't need to be fresh

// Serialize Birdeye calls so concurrent requests for different addresses
// don't all fire at once and trigger 429s on the free tier.
// 350ms gap keeps burst rate under ~3 req/s, well within the free-tier limit.
const QUEUE_DELAY = 350;
let _globalQueue: Promise<unknown> = Promise.resolve();
function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const p = _globalQueue.then(
    () => new Promise<T>((res, rej) => setTimeout(() => fn().then(res, rej), QUEUE_DELAY)),
    () => new Promise<T>((res, rej) => setTimeout(() => fn().then(res, rej), QUEUE_DELAY)),
  );
  _globalQueue = p.then(() => {}, () => {});
  return p;
}

function generateMockHistory(address: string) {
  const seed = address.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const basePrice = (seed % 1000) / 1000 + 0.0001;
  const points: { time: number; value: number }[] = [];
  const now = Math.floor(Date.now() / 1000);
  let price = basePrice;
  for (let i = 23; i >= 0; i--) {
    const change = (Math.random() - 0.48) * 0.08;
    price = Math.max(price * (1 + change), 0.000001);
    points.push({ time: now - i * 3600, value: price });
  }
  return points;
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ address: string }> }
) {
  const { address } = await params;
  const start = Date.now();

  if (!process.env.BIRDEYE_API_KEY) {
    return Response.json({ data: generateMockHistory(address), isMock: true });
  }

  // L1: in-memory
  const l1 = _cache.get(address);
  if (l1 && Date.now() - l1.ts < CACHE_TTL) return Response.json(l1.payload);
  // L2: Redis
  const l2 = await rGet(`birdeye:price:${address}`);
  if (l2) { _cache.set(address, { payload: l2, ts: Date.now() }); return Response.json(l2); }

  // Deduplicate concurrent requests for the same address, then serialize
  // across all addresses to avoid concurrent Birdeye calls on free tier.
  let fetch$ = _inflight.get(address);
  if (!fetch$) {
    fetch$ = enqueue(async () => {
      // Re-check L1 in case a prior queued request already populated it.
      const hit = _cache.get(address);
      if (hit && Date.now() - hit.ts < CACHE_TTL) return hit.payload;

      const now = Math.floor(Date.now() / 1000);
      const dayAgo = now - 86400;
      const url = `${BIRDEYE_BASE}/defi/history_price?address=${address}&address_type=token&type=1H&time_from=${dayAgo}&time_to=${now}`;

      const res = await fetch(url, {
        headers: {
          'x-api-key': process.env.BIRDEYE_API_KEY!,
          'x-chain': 'solana',
        },
        next: { revalidate: 0 },
      });

      if (!res.ok) throw new Error(`Birdeye ${res.status}`);

      const json = await res.json();
      const items = json?.data?.items ?? [];
      const data = items.map((item: { unixTime: number; value: number }) => ({
        time: item.unixTime,
        value: item.value,
      }));

      if (process.env.NODE_ENV === 'development') {
        console.log(`[Birdeye] price-history ${address.slice(0, 8)}… — ${Date.now() - start}ms — OK`);
      }

      const payload = { data: data.length ? data : generateMockHistory(address), isMock: false };
      _cache.set(address, { payload, ts: Date.now() });
      await rSet(`birdeye:price:${address}`, payload, CACHE_TTL / 1000);
      return payload;
    }).finally(() => _inflight.delete(address));

    _inflight.set(address, fetch$);
  }

  try {
    const payload = await fetch$;
    return Response.json(payload);
  } catch (err) {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[Birdeye] price-history — ${Date.now() - start}ms — ERROR`, err);
    }
    return Response.json({ data: generateMockHistory(address), isMock: true });
  }
}
