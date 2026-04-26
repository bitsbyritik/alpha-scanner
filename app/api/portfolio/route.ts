import { NextRequest } from 'next/server';

const BIRDEYE_BASE = 'https://public-api.birdeye.so';

interface PortfolioToken {
  address: string;
  symbol: string;
  name: string;
  balance: number;
  decimals: number;
  usdValue: number;
  price: number;
  priceChange24h: number;
  safetyScore: number | null;
  mintAuthority: boolean;
  freezeAuthority: boolean;
  holderCount: number;
}

function calcSafety(mint: boolean, freeze: boolean, holders: number) {
  let score = 100;
  if (mint) score -= 30;
  if (freeze) score -= 20;
  score += Math.min(30, Math.floor(holders / 50));
  return Math.max(0, Math.min(100, score));
}

const MOCK_PORTFOLIO: PortfolioToken[] = [
  { address: 'So11111111111111111111111111111111111111112', symbol: 'SOL', name: 'Solana', balance: 12.5, decimals: 9, usdValue: 1875, price: 150, priceChange24h: 2.3, safetyScore: 95, mintAuthority: false, freezeAuthority: false, holderCount: 50000 },
  { address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', symbol: 'USDC', name: 'USD Coin', balance: 500, decimals: 6, usdValue: 500, price: 1, priceChange24h: 0, safetyScore: 98, mintAuthority: false, freezeAuthority: false, holderCount: 200000 },
  { address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', symbol: 'BONK', name: 'Bonk', balance: 5000000, decimals: 5, usdValue: 150, price: 0.00003, priceChange24h: 12.4, safetyScore: 72, mintAuthority: false, freezeAuthority: true, holderCount: 1200 },
  { address: 'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So', symbol: 'mSOL', name: 'Marinade SOL', balance: 3.2, decimals: 9, usdValue: 512, price: 160, priceChange24h: 1.8, safetyScore: 88, mintAuthority: false, freezeAuthority: false, holderCount: 8000 },
  { address: 'RLYv2ubRMDLcGG2UyvPmnPmkfuQTsMos2Su6C4C45wv', symbol: 'RELY', name: 'Relay', balance: 2000, decimals: 6, usdValue: 80, price: 0.04, priceChange24h: -5.2, safetyScore: 38, mintAuthority: true, freezeAuthority: true, holderCount: 300 },
];

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const wallet = searchParams.get('wallet');

  if (!wallet) {
    return Response.json({ error: 'wallet param required' }, { status: 400 });
  }

  const start = Date.now();

  if (!process.env.BIRDEYE_API_KEY) {
    return Response.json({ tokens: MOCK_PORTFOLIO, isMock: true, source: 'mock' });
  }

  try {
    const res = await fetch(`${BIRDEYE_BASE}/v1/wallet/token_list?wallet=${wallet}`, {
      headers: {
        'x-api-key': process.env.BIRDEYE_API_KEY,
        'x-chain': 'solana',
      },
    });

    if (!res.ok) throw new Error(`Birdeye ${res.status}`);
    const json = await res.json();

    const rawTokens: Array<{
      address: string;
      symbol: string;
      name: string;
      balance: number;
      decimals: number;
      valueUsd: number;
      priceUsd: number;
      priceChange24hPercent?: number;
    }> = json?.data?.items ?? [];

    // Fetch security for up to 8 tokens
    const tokens: PortfolioToken[] = await Promise.all(
      rawTokens.slice(0, 8).map(async t => {
        let safetyScore = null;
        let mintAuthority = false;
        let freezeAuthority = false;
        let holderCount = 0;

        try {
          const secRes = await fetch(`${BIRDEYE_BASE}/defi/token_security?address=${t.address}`, {
            headers: {
              'x-api-key': process.env.BIRDEYE_API_KEY!,
              'x-chain': 'solana',
            },
          });
          if (secRes.ok) {
            const sec = await secRes.json();
            const d = sec?.data ?? {};
            mintAuthority = !!d.mintAuthority;
            freezeAuthority = !!d.freezeAuthority;
            holderCount = d.holderCount ?? 0;
            safetyScore = calcSafety(mintAuthority, freezeAuthority, holderCount);
          }
        } catch { /* skip security */ }

        return {
          address: t.address,
          symbol: t.symbol ?? '???',
          name: t.name ?? t.symbol ?? 'Unknown',
          balance: t.balance,
          decimals: t.decimals,
          usdValue: t.valueUsd ?? 0,
          price: t.priceUsd ?? 0,
          priceChange24h: t.priceChange24hPercent ?? 0,
          safetyScore,
          mintAuthority,
          freezeAuthority,
          holderCount,
        };
      })
    );

    if (process.env.NODE_ENV === 'development') {
      console.log(`[Birdeye] portfolio ${wallet.slice(0, 8)}… — ${Date.now() - start}ms — OK`);
    }

    return Response.json({ tokens, isMock: false, source: 'birdeye' });
  } catch (err) {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[Birdeye] portfolio — ${Date.now() - start}ms — ERROR`, err);
    }
    return Response.json({ tokens: MOCK_PORTFOLIO, isMock: true, source: 'mock' });
  }
}
