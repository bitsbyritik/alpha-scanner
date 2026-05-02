import { NextRequest } from 'next/server';
import type { NewToken } from '@/app/lib/types';
import { rGet, rSet } from '@/app/lib/redis';

const BASE = 'https://public-api.birdeye.so';
const GOPLUS = 'https://api.gopluslabs.io/api/v1/solana/token_security';
const PAGE_LIMIT = 50;
const SECURITY_LIMIT = 10; // only score the first page; rest get neutral 50

type FilterMode = 'all' | 'safe' | 'gainers' | 'new';

interface SecInfo { mint: boolean; freeze: boolean; holders: number; liquidity: number }

// Birdeye /defi/token_security — L1 (in-memory) → L2 (Redis) → Birdeye.
async function fetchBirdeyeSecurity(
  addresses: string[],
  hdrs: Record<string, string>,
): Promise<Map<string, SecInfo>> {
  const map = new Map<string, SecInfo>();
  const now = Date.now();
  const needFetch: string[] = [];

  for (const addr of addresses) {
    // L1: in-memory (same instance, no network)
    const l1 = _secCache.get(addr);
    if (l1 && now - l1.ts < SEC_CACHE_TTL) { map.set(addr, l1.data); continue; }
    // L2: Redis (cross-instance)
    const l2 = await rGet<SecInfo>(`birdeye:sec:${addr}`);
    if (l2) { map.set(addr, l2); _secCache.set(addr, { data: l2, ts: now }); continue; }
    needFetch.push(addr);
  }

  const BATCH = 5;
  for (let i = 0; i < needFetch.length; i += BATCH) {
    const batch = needFetch.slice(i, i + BATCH);
    await Promise.all(
      batch.map(async addr => {
        try {
          const res = await fetch(`${BASE}/defi/token_security?address=${addr}`, {
            headers: hdrs,
            next: { revalidate: 0 },
          });
          if (!res.ok) return;
          const json = await res.json();
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const d: any = json?.data;
          if (!d) return;
          const info: SecInfo = {
            mint:      !!d.mintAuthority || !!d.mint_authority,
            freeze:    !!d.freezeAuthority || !!d.freeze_authority,
            holders:   parseInt(d.holderCount ?? d.holder_count ?? '0', 10) || 0,
            liquidity: parseFloat(d.liquidity ?? '0') || 0,
          };
          _secCache.set(addr, { data: info, ts: Date.now() });
          await rSet(`birdeye:sec:${addr}`, info, SEC_CACHE_TTL / 1000);
          map.set(addr, info);
        } catch { /* skip */ }
      }),
    );
  }
  return map;
}

// GoPlus free fallback — L1 → L2 → GoPlus.
async function fetchGoPlusSecurity(addresses: string[]): Promise<Map<string, SecInfo>> {
  const map = new Map<string, SecInfo>();
  const now = Date.now();
  const needFetch: string[] = [];

  for (const addr of addresses) {
    const l1 = _secCache.get(addr);
    if (l1 && now - l1.ts < SEC_CACHE_TTL) { map.set(addr, l1.data); continue; }
    const l2 = await rGet<SecInfo>(`birdeye:sec:${addr}`);
    if (l2) { map.set(addr, l2); _secCache.set(addr, { data: l2, ts: now }); continue; }
    needFetch.push(addr);
  }
  if (!needFetch.length) return map;

  try {
    const res = await fetch(`${GOPLUS}?contract_addresses=${needFetch.join(',')}`, {
      next: { revalidate: 0 },
    });
    if (!res.ok) return map;
    const json = await res.json();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const [addr, d] of Object.entries<any>(json?.result ?? {})) {
      const info: SecInfo = {
        mint:      !!d.mint_authority,
        freeze:    !!d.freeze_authority,
        holders:   parseInt(d.holder_count ?? '0', 10) || 0,
        liquidity: 0,
      };
      _secCache.set(addr, { data: info, ts: Date.now() });
      await rSet(`birdeye:sec:${addr}`, info, SEC_CACHE_TTL / 1000);
      map.set(addr, info);
    }
  } catch { /* fall back silently */ }
  return map;
}

function deriveSafetyScore(sec: SecInfo | undefined): number {
  let score = 100;
  if (!sec) return 50; // no data → neutral
  if (sec.mint)   score -= 30;
  if (sec.freeze) score -= 20;
  if (sec.holders < 100)  score -= 20;
  else if (sec.holders < 500) score -= 10;
  if (sec.liquidity === 0) score -= 20;
  return Math.max(0, Math.min(100, score));
}

function log(endpoint: string, start: number, ok: boolean) {
  if (process.env.NODE_ENV === 'development') {
    console.log(`[Birdeye] ${endpoint} — ${Date.now() - start}ms — ${ok ? '✓ OK' : '✗ ERROR'}`);
  }
}

const MOCK: NewToken[] = [
  { address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', symbol: 'BONK', name: 'Bonk', price: 0.00002341, volume24h: 45230000, priceChange24h: 23.45, createdAt: new Date(Date.now() - 7200000).toISOString(), safetyScore: 82, mintAuthority: false, freezeAuthority: false, holderCount: 450000 },
  { address: 'HxhWkVpk5NS4Ltg5nij2G671CKXFRKX5L8R3WS5QvNa', symbol: 'HAWK', name: 'HawkFi', price: 0.003421, volume24h: 2340000, priceChange24h: 128.45, createdAt: new Date(Date.now() - 900000).toISOString(), safetyScore: 56, mintAuthority: false, freezeAuthority: false, holderCount: 3400 },
  { address: 'GFX1ZjR2P15tmrSwow6FjyDYcEkonaQ4h6eCPFBJFMa', symbol: 'GOFX', name: 'GooseFX', price: 0.0892, volume24h: 890000, priceChange24h: 45.32, createdAt: new Date(Date.now() - 1800000).toISOString(), safetyScore: 43, mintAuthority: true, freezeAuthority: true, holderCount: 8700 },
  { address: 'orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE', symbol: 'ORCA', name: 'Orca', price: 3.234, volume24h: 5600000, priceChange24h: -3.45, createdAt: new Date(Date.now() - 28800000).toISOString(), safetyScore: 88, mintAuthority: false, freezeAuthority: false, holderCount: 234000 },
  { address: 'RAYvRmAVmN1TiTTDFUDqMQUcS9gxRCVpbgHKcB2LGG', symbol: 'RAY', name: 'Raydium', price: 2.847, volume24h: 12300000, priceChange24h: 8.72, createdAt: new Date(Date.now() - 3600000).toISOString(), safetyScore: 74, mintAuthority: true, freezeAuthority: false, holderCount: 125000 },
  { address: 'kinXdEcpDQeHPEuQnqmUgtYykqKGVFq6CeVX5iAHJq6', symbol: 'KIN', name: 'Kin', price: 0.0000823, volume24h: 345000, priceChange24h: 67.89, createdAt: new Date(Date.now() - 600000).toISOString(), safetyScore: 38, mintAuthority: true, freezeAuthority: true, holderCount: 1200 },
  { address: 'MNDEFzGvMt87ueuHvVU9VcTqsAP5b3fTGPsHuuPA5ey', symbol: 'MNDE', name: 'Marinade', price: 0.0923, volume24h: 1230000, priceChange24h: 12.34, createdAt: new Date(Date.now() - 5400000).toISOString(), safetyScore: 79, mintAuthority: false, freezeAuthority: false, holderCount: 45000 },
  { address: 'SRMuApVNdxXokk5GT7XD5cUUgXMBCoAz2LHeuAoKWRt', symbol: 'SRM', name: 'Serum', price: 0.1234, volume24h: 678000, priceChange24h: -8.91, createdAt: new Date(Date.now() - 10800000).toISOString(), safetyScore: 65, mintAuthority: true, freezeAuthority: false, holderCount: 67000 },
  { address: 'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So', symbol: 'mSOL', name: 'Marinade SOL', price: 168.42, volume24h: 8900000, priceChange24h: -1.23, createdAt: new Date(Date.now() - 21600000).toISOString(), safetyScore: 91, mintAuthority: false, freezeAuthority: false, holderCount: 87000 },
  { address: 'StepAscQoEioFxxWGnh2sLBDFp9d8rvKz2Yp39iDpyT', symbol: 'STEP', name: 'Step Finance', price: 0.0412, volume24h: 456000, priceChange24h: 34.67, createdAt: new Date(Date.now() - 420000).toISOString(), safetyScore: 71, mintAuthority: false, freezeAuthority: false, holderCount: 22000 },
];

// Response cache keyed by filter+offset.
const _cache = new Map<string, { payload: unknown; ts: number }>();
const CACHE_TTL = 120_000;

// Address-level security cache — survives filter switches so the same token
// is never re-scored within 10 minutes regardless of which filter fetches it.
const _secCache = new Map<string, { data: SecInfo; ts: number }>();
const SEC_CACHE_TTL = 600_000; // 10 min

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const filter = (url.searchParams.get('filter') ?? 'all') as FilterMode;
  const offset = Math.max(0, parseInt(url.searchParams.get('offset') ?? '0', 10));

  const apiKey = process.env.BIRDEYE_API_KEY;
  const hdrs = {
    'x-api-key': apiKey ?? '',
    'x-chain': 'solana',
    'Content-Type': 'application/json',
  };

  if (!apiKey) {
    const start = offset;
    const mockPage = Array.from({ length: PAGE_LIMIT }, (_, i) => MOCK[(start + i) % MOCK.length]);
    const hasMore = offset + PAGE_LIMIT < MOCK.length * 3;
    return Response.json({ tokens: mockPage, isMock: true, source: 'mock', filter, fetchedAt: new Date().toISOString(), hasMore });
  }

  const cacheKey = `${filter}:${offset}`;
  // L1: in-memory
  const l1 = _cache.get(cacheKey);
  if (l1 && Date.now() - l1.ts < CACHE_TTL) return Response.json(l1.payload);
  // L2: Redis
  const l2 = await rGet(`birdeye:listings:${cacheKey}`);
  if (l2) { _cache.set(cacheKey, { payload: l2, ts: Date.now() }); return Response.json(l2); }

  const start = Date.now();
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let items: any[] = [];
    let source = 'birdeye';
    let endpointLabel = '';
    let hasMore = false;

    if (filter === 'new') {
      // Try dedicated new listing endpoint first.
      const newRes = await fetch(
        `${BASE}/v2/tokens/new_listing?limit=${PAGE_LIMIT}&offset=${offset}&meme_platform_enabled=false`,
        { headers: hdrs, next: { revalidate: 0 } },
      );
      log(`/v2/tokens/new_listing (offset=${offset})`, start, newRes.ok);

      if (newRes.ok) {
        const newJson = await newRes.json();
        items = newJson?.data?.items ?? newJson?.data ?? [];
        endpointLabel = '/v2/tokens/new_listing';
        hasMore = items.length === PAGE_LIMIT;
      } else {
        // Fallback: tokenlist sorted by last trade time.
        const fbRes = await fetch(
          `${BASE}/defi/tokenlist?sort_by=lastTradeUnixTime&sort_type=desc&offset=${offset}&limit=${PAGE_LIMIT}&min_liquidity=100&max_liquidity=300000`,
          { headers: hdrs, next: { revalidate: 0 } },
        );
        log(`/defi/tokenlist (sort=lastTradeUnixTime fallback)`, start, fbRes.ok);
        if (!fbRes.ok) throw new Error(`${fbRes.status}`);
        const fbJson = await fbRes.json();
        items = fbJson?.data?.tokens ?? fbJson?.data?.items ?? [];
        endpointLabel = '/defi/tokenlist?sort_by=lastTradeUnixTime';
        hasMore = items.length === PAGE_LIMIT;
      }
    } else {
      // all/safe/gainers all use tokenlist, differing only in sort_by.
      const sortBy = filter === 'gainers' ? 'v24hChangePercent' : 'v24hUSD';
      const listRes = await fetch(
        `${BASE}/defi/tokenlist?sort_by=${sortBy}&sort_type=desc&offset=${offset}&limit=${PAGE_LIMIT}&min_liquidity=100&max_liquidity=300000`,
        { headers: hdrs, next: { revalidate: 0 } },
      );
      log(`/defi/tokenlist (sort=${sortBy} offset=${offset})`, start, listRes.ok);
      if (!listRes.ok) throw new Error(`${listRes.status}`);
      const listJson = await listRes.json();
      items = listJson?.data?.tokens ?? listJson?.data?.items ?? [];
      endpointLabel = filter === 'gainers'
        ? '/defi/tokenlist?sort_by=v24hChangePercent'
        : '/defi/tokenlist?sort_by=v24hUSD';
      hasMore = items.length === PAGE_LIMIT;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const addresses: string[] = items.map((t: any) => t.address as string);

    // Only score the first page worth of tokens — tokens beyond that get the
    // neutral score (50) and will be scored when the user paginates to them.
    const secAddresses = addresses.slice(0, SECURITY_LIMIT);
    let security = await fetchBirdeyeSecurity(secAddresses, hdrs);
    if (security.size === 0) {
      security = await fetchGoPlusSecurity(addresses);
      if (security.size > 0) source = 'birdeye+goplus';
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tokens: NewToken[] = items.map((t: any) => {
      const sec = security.get(t.address);
      const priceChange = t.price24hChangePercent ?? t.v24hChangePercent ?? t.priceChange24h ?? 0;
      const volume = t.v24hUSD ?? t.volume24hUSD ?? t.volume24h ?? 0;
      return {
        address:        t.address,
        symbol:         t.symbol ?? 'UNKNOWN',
        name:           t.name ?? t.symbol ?? 'Unknown',
        price:          t.price ?? 0,
        volume24h:      volume,
        priceChange24h: priceChange,
        createdAt:      t.lastTradeUnixTime
          ? new Date(t.lastTradeUnixTime * 1000).toISOString()
          : (t.blockUnixTime ? new Date(t.blockUnixTime * 1000).toISOString() : new Date().toISOString()),
        safetyScore:     deriveSafetyScore(sec),
        mintAuthority:   sec?.mint   ?? false,
        freezeAuthority: sec?.freeze ?? false,
        holderCount:     sec?.holders ?? 0,
      };
    });

    const payload = { tokens, isMock: false, source, filter, endpointLabel, fetchedAt: new Date().toISOString(), hasMore };
    _cache.set(cacheKey, { payload, ts: Date.now() });
    await rSet(`birdeye:listings:${cacheKey}`, payload, CACHE_TTL / 1000);
    return Response.json(payload);
  } catch (err) {
    console.error('[new-listings] API error, using mock:', err);
    return Response.json({ tokens: MOCK, isMock: true, source: 'mock', filter, fetchedAt: new Date().toISOString(), hasMore: false });
  }
}
