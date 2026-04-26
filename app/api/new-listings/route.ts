import type { NewToken } from '@/app/lib/types';

const BASE = 'https://public-api.birdeye.so';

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

let _cache: { payload: unknown; ts: number } | null = null;
const CACHE_TTL = 30_000;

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

  if (_cache && Date.now() - _cache.ts < CACHE_TTL) {
    return Response.json(_cache.payload);
  }

  const start = Date.now();
  try {
    // Use tokenlist filtered to low-liquidity/high-volume tokens as a new listings proxy.
    // The v2/tokens/new_listing endpoint 301-redirects and requires a higher API tier.
    const listRes = await fetch(
      `${BASE}/defi/tokenlist?sort_by=v24hUSD&sort_type=desc&offset=0&limit=20&min_liquidity=500&max_liquidity=300000`,
      { headers: hdrs, next: { revalidate: 0 } }
    );
    log('/defi/tokenlist (new-listings)', start, listRes.ok);

    if (!listRes.ok) throw new Error(`${listRes.status}`);

    const listJson = await listRes.json();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const items: any[] = listJson?.data?.tokens ?? listJson?.data?.items ?? [];
    const top10 = items.slice(0, 10);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tokens: NewToken[] = top10.map((t: any) => ({
      address: t.address,
      symbol: t.symbol ?? 'UNKNOWN',
      name: t.name ?? t.symbol ?? 'Unknown',
      price: t.price ?? 0,
      volume24h: t.v24hUSD ?? t.volume24hUSD ?? 0,
      priceChange24h: t.v24hChangePercent ?? t.priceChange24h ?? 0,
      createdAt: t.lastTradeUnixTime
        ? new Date(t.lastTradeUnixTime * 1000).toISOString()
        : new Date().toISOString(),
      safetyScore: 100,
      mintAuthority: false,
      freezeAuthority: false,
      holderCount: 0,
    }));

    const payload = { tokens, isMock: false, source: 'birdeye' };
    _cache = { payload, ts: Date.now() };
    return Response.json(payload);
  } catch (err) {
    console.error('[new-listings] API error, using mock:', err);
    return Response.json({ tokens: MOCK, isMock: true, source: 'mock' });
  }
}
