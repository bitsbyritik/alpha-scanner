import type { TrendingToken } from '@/app/lib/types';
import { rGet, rSet } from '@/app/lib/redis';

const BASE = 'https://public-api.birdeye.so';

function log(endpoint: string, start: number, ok: boolean) {
  if (process.env.NODE_ENV === 'development') {
    console.log(`[Birdeye] ${endpoint} — ${Date.now() - start}ms — ${ok ? '✓ OK' : '✗ ERROR'}`);
  }
}

const MOCK: TrendingToken[] = [
  { rank: 1,  address: 'So11111111111111111111111111111111111111112',  symbol: 'SOL',   name: 'Solana',          price: 142.87,     priceChange24h: 4.32,   volume24h: 2340000000, safetyScore: 98 },
  { rank: 2,  address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', symbol: 'BONK', name: 'Bonk',          price: 0.00002341,  priceChange24h: 23.45,  volume24h: 890000000,  safetyScore: 82 },
  { rank: 3,  address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', symbol: 'USDC', name: 'USD Coin',       price: 1.0001,      priceChange24h: 0.01,   volume24h: 567000000,  safetyScore: 95 },
  { rank: 4,  address: 'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So', symbol: 'mSOL', name: 'Marinade SOL',   price: 168.42,      priceChange24h: -1.23,  volume24h: 234000000,  safetyScore: 91 },
  { rank: 5,  address: 'RAYvRmAVmN1TiTTDFUDqMQUcS9gxRCVpbgHKcB2LGG',  symbol: 'RAY',  name: 'Raydium',         price: 2.847,       priceChange24h: 8.72,   volume24h: 123000000,  safetyScore: 74 },
  { rank: 6,  address: 'orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE', symbol: 'ORCA', name: 'Orca',            price: 3.234,       priceChange24h: -3.45,  volume24h: 98000000,   safetyScore: 88 },
  { rank: 7,  address: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',  symbol: 'JUP',  name: 'Jupiter',         price: 0.8923,      priceChange24h: 15.67,  volume24h: 87000000,   safetyScore: 86 },
  { rank: 8,  address: 'HxhWkVpk5NS4Ltg5nij2G671CKXFRKX5L8R3WS5QvNa', symbol: 'HAWK', name: 'HawkFi',          price: 0.003421,    priceChange24h: 128.45, volume24h: 76000000,   safetyScore: 56 },
  { rank: 9,  address: 'MNDEFzGvMt87ueuHvVU9VcTqsAP5b3fTGPsHuuPA5ey', symbol: 'MNDE', name: 'Marinade',        price: 0.0923,      priceChange24h: 12.34,  volume24h: 45000000,   safetyScore: 79 },
  { rank: 10, address: 'GFX1ZjR2P15tmrSwow6FjyDYcEkonaQ4h6eCPFBJFMa',  symbol: 'GOFX', name: 'GooseFX',         price: 0.0892,      priceChange24h: 45.32,  volume24h: 34000000,   safetyScore: 43 },
  { rank: 11, address: 'SRMuApVNdxXokk5GT7XD5cUUgXMBCoAz2LHeuAoKWRt', symbol: 'SRM',  name: 'Serum',           price: 0.1234,      priceChange24h: -8.91,  volume24h: 23000000,   safetyScore: 65 },
  { rank: 12, address: 'StepAscQoEioFxxWGnh2sLBDFp9d8rvKz2Yp39iDpyT',  symbol: 'STEP', name: 'Step Finance',    price: 0.0412,      priceChange24h: 34.67,  volume24h: 18000000,   safetyScore: 71 },
  { rank: 13, address: 'kinXdEcpDQeHPEuQnqmUgtYykqKGVFq6CeVX5iAHJq6',  symbol: 'KIN',  name: 'Kin',             price: 0.0000823,   priceChange24h: 67.89,  volume24h: 12000000,   safetyScore: 38 },
  { rank: 14, address: 'ATLASXmbPQxBUYbxPsV97usA3fPQYEqzQBUHgiFCUsXx', symbol: 'ATLAS', name: 'Star Atlas',     price: 0.00341,     priceChange24h: -12.34, volume24h: 9800000,    safetyScore: 72 },
  { rank: 15, address: 'poLisWXnNRwC6oBu1vHiuKzmDiZ4vAGGR5T9iU5Gyf8',  symbol: 'POLIS', name: 'Star Atlas Polis', price: 0.00892,   priceChange24h: -7.23,  volume24h: 8700000,    safetyScore: 73 },
  { rank: 16, address: 'SLNDpmoWTVADgEdndyvWzroNL7zSi1dF9PC3xHGtPwp',  symbol: 'SLND', name: 'Solend',          price: 0.5621,      priceChange24h: 5.43,   volume24h: 7600000,    safetyScore: 81 },
  { rank: 17, address: 'LFNTYraetVioAPnGJht4yNg2aUZFXR776cMeN9VMjXp',  symbol: 'LFNTY', name: 'Lifinity',       price: 1.234,       priceChange24h: 3.21,   volume24h: 6500000,    safetyScore: 77 },
  { rank: 18, address: 'port7uDov3aiMDECFDKQBPvKQMchFpNdMgFn1mBzrDV',  symbol: 'PORT', name: 'Port Finance',    price: 0.1892,      priceChange24h: -4.56,  volume24h: 5400000,    safetyScore: 69 },
  { rank: 19, address: 'RLBxxFkseAZ4RgJH3Sqn8jXxhmGoz9jWxDNt1drHrZe',  symbol: 'RLB',  name: 'Rollbit Coin',    price: 0.2341,      priceChange24h: 18.92,  volume24h: 4300000,    safetyScore: 63 },
  { rank: 20, address: 'GENEtH5amGSi8kHAtQoezp1XEXwZJ8vcuePYnXdKrMYz', symbol: 'GENE', name: 'GenopetsGENE',   price: 0.5123,      priceChange24h: 9.87,   volume24h: 3200000,    safetyScore: 76 },
];

// 2-minute in-memory cache — trending rank changes slowly; 30s was overkill.
let _cache: { payload: unknown; ts: number } | null = null;
const CACHE_TTL = 120_000;

export async function GET() {
  const apiKey = process.env.BIRDEYE_API_KEY;
  const hdrs = {
    'x-api-key': apiKey ?? '',
    'x-chain': 'solana',
    'Content-Type': 'application/json',
  };

  if (!apiKey) {
    return Response.json({ tokens: MOCK, isMock: true, source: 'mock' });
  }

  // L1: in-memory
  if (_cache && Date.now() - _cache.ts < CACHE_TTL) return Response.json(_cache.payload);
  // L2: Redis
  const l2 = await rGet('birdeye:trending');
  if (l2) { _cache = { payload: l2, ts: Date.now() }; return Response.json(l2); }

  const start = Date.now();
  try {
    const res = await fetch(
      `${BASE}/defi/token_trending?sort_by=rank&sort_type=asc&offset=0&limit=20`,
      { headers: hdrs, next: { revalidate: 0 } }
    );
    log('/defi/token_trending', start, res.ok);

    if (!res.ok) throw new Error(`${res.status}`);

    const json = await res.json();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const items: any[] = json?.data?.tokens ?? json?.data?.items ?? json?.data ?? [];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tokens: TrendingToken[] = items.map((t: any, i: number) => ({
      rank: t.rank ?? i + 1,
      address: t.address,
      symbol: t.symbol ?? 'UNKNOWN',
      name: t.name ?? t.symbol ?? 'Unknown',
      price: t.price ?? 0,
      priceChange24h: t.price24hChangePercent ?? t.priceChange24h ?? 0,
      volume24h: t.volume24hUSD ?? t.v24hUSD ?? 0,
      safetyScore: 70,
    }));

    const payload = { tokens, isMock: false, source: 'birdeye' };
    _cache = { payload, ts: Date.now() };
    await rSet('birdeye:trending', payload, CACHE_TTL / 1000);
    return Response.json(payload);
  } catch (err) {
    console.error('[trending] API error, using mock:', err);
    return Response.json({ tokens: MOCK, isMock: true, source: 'mock' });
  }
}
