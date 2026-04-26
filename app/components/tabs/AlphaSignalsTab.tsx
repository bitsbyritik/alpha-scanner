'use client';

import { useState, useEffect } from 'react';
import SignalFeed from '../SignalFeed';
import StatCard from '../StatCard';
import { formatVolume } from '@/app/lib/utils';
import type { NewToken, TrendingToken, WhaleTransaction, AlphaSignal, SignalType } from '@/app/lib/types';

function generateSignals(
  newTokens: NewToken[],
  trending: TrendingToken[],
  whaleTxs: WhaleTransaction[]
): AlphaSignal[] {
  const signals: AlphaSignal[] = [];

  // BREAKOUT: trending tokens with significant upside moves
  trending.forEach(token => {
    if (token.priceChange24h > 15) {
      signals.push({
        id: `breakout-trending-${token.address}`,
        type: 'BREAKOUT',
        conviction: Math.min(100, Math.round(50 + token.priceChange24h * 0.8)),
        token: token.name,
        tokenSymbol: token.symbol,
        description: `${token.symbol} surged ${token.priceChange24h.toFixed(1)}% in 24h with ${formatVolume(token.volume24h)} volume`,
        timestamp: new Date().toISOString(),
      });
    }
  });

  // BREAKOUT: new token pumping fast
  newTokens.forEach(token => {
    if (token.priceChange24h > 50) {
      signals.push({
        id: `breakout-new-${token.address}`,
        type: 'BREAKOUT',
        conviction: Math.min(100, Math.round(40 + token.priceChange24h * 0.4)),
        token: token.name,
        tokenSymbol: token.symbol,
        description: `Newly listed ${token.symbol} up ${token.priceChange24h.toFixed(1)}% — volume ${formatVolume(token.volume24h)}`,
        timestamp: token.createdAt,
      });
    }
  });

  // WHALE_IN: large whale buy transactions
  whaleTxs.filter(tx => tx.type === 'BUY').forEach(tx => {
    signals.push({
      id: `whale-in-${tx.wallet}-${tx.timestamp}`,
      type: 'WHALE_IN',
      conviction: Math.min(100, Math.round(50 + tx.usdAmount / 12000)),
      token: tx.tokenSymbol,
      tokenSymbol: tx.tokenSymbol,
      description: `${tx.walletLabel} accumulated ${formatVolume(tx.usdAmount)} of ${tx.tokenSymbol}`,
      timestamp: tx.timestamp,
    });
  });

  // DUMP_ALERT: whale sell transactions
  whaleTxs.filter(tx => tx.type === 'SELL').forEach(tx => {
    signals.push({
      id: `dump-${tx.wallet}-${tx.timestamp}`,
      type: 'DUMP_ALERT',
      conviction: Math.min(100, Math.round(45 + tx.usdAmount / 15000)),
      token: tx.tokenSymbol,
      tokenSymbol: tx.tokenSymbol,
      description: `${tx.walletLabel} offloaded ${formatVolume(tx.usdAmount)} of ${tx.tokenSymbol} — watch for downside`,
      timestamp: tx.timestamp,
    });
  });

  // NEW_LISTING: safe newly listed tokens with meaningful volume
  newTokens
    .filter(t => t.safetyScore >= 70 && t.volume24h > 500_000)
    .forEach(token => {
      signals.push({
        id: `new-listing-${token.address}`,
        type: 'NEW_LISTING',
        conviction: Math.max(60, token.safetyScore - 10),
        token: token.name,
        tokenSymbol: token.symbol,
        description: `${token.symbol} listed with ${token.safetyScore}/100 safety score and ${formatVolume(token.volume24h)} 24h volume`,
        timestamp: token.createdAt,
      });
    });

  return signals
    .sort((a, b) => b.conviction - a.conviction)
    .slice(0, 20);
}

function countByType(signals: AlphaSignal[], type: SignalType) {
  return signals.filter(s => s.type === type).length;
}

export default function AlphaSignalsTab() {
  const [signals, setSignals] = useState<AlphaSignal[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMock, setIsMock] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        // Sequential fetches to avoid saturating the free-tier rate limit.
        const trendRes  = await fetch('/api/trending');
        const trendJson = await trendRes.json();
        const newRes    = await fetch('/api/new-listings');
        const newJson   = await newRes.json();
        const whaleRes  = await fetch('/api/whale-tracker');
        const whaleJson = await whaleRes.json();

        const generated = generateSignals(
          newJson.tokens ?? [],
          trendJson.tokens ?? [],
          whaleJson.transactions ?? []
        );

        setSignals(generated);
        setIsMock(newJson.isMock || trendJson.isMock || whaleJson.isMock);
      } catch (err) {
        console.error('[alpha-signals] failed to synthesize signals:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const avgConviction = signals.length > 0
    ? Math.round(signals.reduce((s, sig) => s + sig.conviction, 0) / signals.length)
    : 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Total Signals" value={`${signals.length}`} accent="purple" />
        <StatCard label="Avg Conviction" value={`${avgConviction}`} sub="out of 100" accent={avgConviction >= 70 ? 'green' : 'amber'} />
        <StatCard label="Whale Moves" value={`${countByType(signals, 'WHALE_IN') + countByType(signals, 'DUMP_ALERT')}`} accent="blue" />
        <StatCard label="Dump Alerts" value={`${countByType(signals, 'DUMP_ALERT')}`} accent="red" />
      </div>

      {isMock && (
        <div
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs"
          style={{
            backgroundColor: 'rgba(245,166,35,0.1)',
            border: '1px solid rgba(245,166,35,0.3)',
            color: '#f5a623',
            fontFamily: 'var(--font-space-mono), monospace',
          }}
        >
          ⚡ Signals synthesized from demo data — add BIRDEYE_API_KEY for live signals
        </div>
      )}

      {/* Signal type legend */}
      <div className="flex flex-wrap gap-3">
        {([
          { type: 'BREAKOUT',    color: '#4da8ff', label: 'BREAKOUT — Volume spike or price surge' },
          { type: 'WHALE_IN',    color: '#00ff88', label: 'WHALE IN — Large buy detected' },
          { type: 'NEW_LISTING', color: '#a78bfa', label: 'NEW LISTING — Safe fresh token' },
          { type: 'DUMP_ALERT',  color: '#ff3b5c', label: 'DUMP ALERT — Large sell detected' },
        ] as const).map(({ color, label }) => (
          <div key={label} className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
            <span className="text-xs" style={{ color: '#718096', fontFamily: 'var(--font-space-mono), monospace' }}>
              {label}
            </span>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton rounded-lg h-24" />
          ))}
        </div>
      ) : (
        <SignalFeed signals={signals} maxHeight={600} />
      )}
    </div>
  );
}
