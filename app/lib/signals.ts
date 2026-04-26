import type { AlphaSignal, TrendingToken, WhaleTransaction, NewToken } from './types';

export function generateSignals(
  newTokens: NewToken[],
  trending: TrendingToken[],
  whaleTxs: WhaleTransaction[]
): AlphaSignal[] {
  const signals: AlphaSignal[] = [];

  trending.forEach(token => {
    if (token.priceChange24h > 15) {
      signals.push({
        id: `breakout-${token.address}`,
        type: 'BREAKOUT',
        conviction: Math.min(100, Math.round(50 + token.priceChange24h * 0.8)),
        token: token.address,
        tokenSymbol: token.symbol,
        description: `${token.symbol} up ${token.priceChange24h.toFixed(1)}% — ranked #${token.rank} with $${(token.volume24h / 1e6).toFixed(1)}M volume`,
        timestamp: new Date().toISOString(),
      });
    }
  });

  whaleTxs.forEach(tx => {
    if (tx.type === 'BUY') {
      signals.push({
        id: `whale-in-${tx.wallet}-${tx.timestamp}`,
        type: 'WHALE_IN',
        conviction: Math.min(100, Math.round(50 + tx.usdAmount / 12000)),
        token: tx.tokenAddress,
        tokenSymbol: tx.tokenSymbol,
        description: `${tx.walletLabel} bought $${(tx.usdAmount / 1000).toFixed(0)}k of ${tx.tokenSymbol}`,
        timestamp: tx.timestamp,
      });
    } else {
      signals.push({
        id: `dump-${tx.wallet}-${tx.timestamp}`,
        type: 'DUMP_ALERT',
        conviction: Math.min(100, Math.round(50 + tx.usdAmount / 10000)),
        token: tx.tokenAddress,
        tokenSymbol: tx.tokenSymbol,
        description: `${tx.walletLabel} sold $${(tx.usdAmount / 1000).toFixed(0)}k of ${tx.tokenSymbol} — watch for cascade`,
        timestamp: tx.timestamp,
      });
    }
  });

  newTokens
    .filter(t => (t.safetyScore ?? 0) >= 70 && t.volume24h > 500000)
    .forEach(token => {
      signals.push({
        id: `new-listing-${token.address}`,
        type: 'NEW_LISTING',
        conviction: Math.min(100, Math.round(40 + (token.safetyScore ?? 0) * 0.4 + token.volume24h / 100000)),
        token: token.address,
        tokenSymbol: token.symbol,
        description: `${token.symbol} new listing — safety score ${token.safetyScore}, $${(token.volume24h / 1000).toFixed(0)}k volume`,
        timestamp: token.createdAt,
      });
    });

  return signals.sort((a, b) => b.conviction - a.conviction).slice(0, 10);
}
