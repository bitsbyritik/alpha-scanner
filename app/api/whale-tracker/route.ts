import type { WhaleTransaction } from '@/app/lib/types';
import { rGet, rSet } from '@/app/lib/redis';

const BASE = 'https://public-api.birdeye.so';

function log(endpoint: string, start: number, ok: boolean) {
  if (process.env.NODE_ENV === 'development') {
    console.log(`[Birdeye] ${endpoint} — ${Date.now() - start}ms — ${ok ? '✓ OK' : '✗ ERROR'}`);
  }
}

// Monitor large trades on high-liquidity tokens.
// /v1/wallet/transaction_history requires a higher API tier, so we use
// /defi/txs/token per token and sort by trade size.
const MONITORED_TOKENS = [
  { address: 'So11111111111111111111111111111111111111112',  symbol: 'SOL'  },
  { address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', symbol: 'BONK' },
];

const MIN_USD = 10;

const MOCK: WhaleTransaction[] = [
  { wallet: '9n4nbM75f5Ui33ZbPYXn59EwSgE8CGsHtAeTH5YFeJ9E', walletLabel: 'Whale Alpha',   type: 'BUY',  tokenAddress: 'So11111111111111111111111111111111111111112',  tokenSymbol: 'SOL',  usdAmount: 287500,  timestamp: new Date(Date.now() -   5 * 60000).toISOString() },
  { wallet: '5tzFkiKscXHK5ZXCGbXZxdw7gTjjD1mBwuoFbhUvuAi9', walletLabel: 'Whale Beta',  type: 'SELL', tokenAddress: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', tokenSymbol: 'BONK', usdAmount: 134200,  timestamp: new Date(Date.now() -  18 * 60000).toISOString() },
  { wallet: '7qbRF6YsyGuCUFFoBFUFSqCsSFDSdLpopJBc1yzvwRHX',  walletLabel: 'Whale Gamma', type: 'BUY',  tokenAddress: 'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So',  tokenSymbol: 'mSOL', usdAmount: 892000,  timestamp: new Date(Date.now() -  42 * 60000).toISOString() },
  { wallet: '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsBu24GXo',  walletLabel: 'Whale Delta', type: 'BUY',  tokenAddress: 'HxhWkVpk5NS4Ltg5nij2G671CKXFRKX5L8R3WS5QvNa',  tokenSymbol: 'HAWK', usdAmount: 67300,   timestamp: new Date(Date.now() -  71 * 60000).toISOString() },
  { wallet: 'CuieVDEDtLo7FypA9SbLM9saXFdb1dsshEkyErMqkRQq',  walletLabel: 'Whale Epsilon', type: 'SELL', tokenAddress: 'orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE', tokenSymbol: 'ORCA', usdAmount: 213400, timestamp: new Date(Date.now() - 127 * 60000).toISOString() },
  { wallet: '9n4nbM75f5Ui33ZbPYXn59EwSgE8CGsHtAeTH5YFeJ9E', walletLabel: 'Whale Alpha',   type: 'BUY',  tokenAddress: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',  tokenSymbol: 'JUP',  usdAmount: 458900,  timestamp: new Date(Date.now() - 183 * 60000).toISOString() },
  { wallet: '5tzFkiKscXHK5ZXCGbXZxdw7gTjjD1mBwuoFbhUvuAi9', walletLabel: 'Whale Beta',  type: 'SELL', tokenAddress: 'kinXdEcpDQeHPEuQnqmUgtYykqKGVFq6CeVX5iAHJq6',  tokenSymbol: 'KIN',  usdAmount: 78650,   timestamp: new Date(Date.now() - 241 * 60000).toISOString() },
  { wallet: '7qbRF6YsyGuCUFFoBFUFSqCsSFDSdLpopJBc1yzvwRHX',  walletLabel: 'Whale Gamma', type: 'BUY',  tokenAddress: 'RAYvRmAVmN1TiTTDFUDqMQUcS9gxRCVpbgHKcB2LGG',   tokenSymbol: 'RAY',  usdAmount: 124000,  timestamp: new Date(Date.now() - 312 * 60000).toISOString() },
];

function walletLabel(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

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
    return Response.json({ transactions: MOCK, isMock: true, source: 'mock' });
  }

  // L1: in-memory
  if (_cache && Date.now() - _cache.ts < CACHE_TTL) return Response.json(_cache.payload);
  // L2: Redis
  const l2 = await rGet('birdeye:whales');
  if (l2) { _cache = { payload: l2, ts: Date.now() }; return Response.json(l2); }

  try {
    const allTxs: WhaleTransaction[] = [];

    // Sequential to avoid concurrent Birdeye requests on free tier.
    for (const { address, symbol } of MONITORED_TOKENS) {
      const start = Date.now();
      try {
        const res = await fetch(
          `${BASE}/defi/txs/token?address=${address}&tx_type=swap&sort_type=desc&offset=0&limit=50`,
          { headers: hdrs, next: { revalidate: 0 } }
        );
        log(`/defi/txs/token?address=${symbol}`, start, res.ok);
        if (!res.ok) continue;

        const json = await res.json();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const items: any[] = json?.data?.items ?? [];

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        for (const tx of items.map((tx: any) => {
          const quoteSide = tx.quote ?? tx.to ?? null;
          const baseSide = tx.base ?? tx.from ?? null;
          if (!quoteSide || !baseSide) return null;

          const usdAmount = Math.abs((quoteSide.uiAmount ?? 0) * (quoteSide.price ?? 0));
          if (usdAmount < MIN_USD) return null;

          const type: 'BUY' | 'SELL' = tx.side === 'sell' ? 'SELL' : 'BUY';
          const owner = tx.owner ?? 'unknown';

          return {
            wallet: owner,
            walletLabel: walletLabel(owner),
            type,
            tokenAddress: baseSide.address ?? address,
            tokenSymbol: baseSide.symbol ?? symbol,
            usdAmount,
            timestamp: tx.blockUnixTime
              ? new Date(tx.blockUnixTime * 1000).toISOString()
              : new Date().toISOString(),
          } satisfies WhaleTransaction;
        })) {
          if (tx) allTxs.push(tx);
        }
      } catch { /* skip this token on error */ }
    }

    const transactions = allTxs
      .sort((a, b) => b.usdAmount - a.usdAmount)
      .slice(0, 20);

    if (transactions.length === 0) {
      return Response.json({ transactions: MOCK, isMock: true, source: 'mock' });
    }

    const payload = { transactions, isMock: false, source: 'birdeye' };
    _cache = { payload, ts: Date.now() };
    await rSet('birdeye:whales', payload, CACHE_TTL / 1000);
    return Response.json(payload);
  } catch (err) {
    console.error('[whale-tracker] API error, using mock:', err);
    return Response.json({ transactions: MOCK, isMock: true, source: 'mock' });
  }
}
