'use client';

import { useState, useEffect } from 'react';
import SafetyRing from '../SafetyRing';
import StatCard from '../StatCard';
import { TokenListSkeleton } from '../skeletons/TokenRowSkeleton';
import { formatPrice, formatVolume, truncateAddress, safetyLabel, safetyColor } from '@/app/lib/utils';
import type { TrendingToken } from '@/app/lib/types';
import dynamic from 'next/dynamic';

const Sparkline = dynamic(() => import('../Sparkline'), { ssr: false, loading: () => <div className="skeleton" style={{ width: 120, height: 40 }} /> });

const RANK_STYLES: Record<number, { color: string; label: string }> = {
  1: { color: '#FFD700', label: '🥇' },
  2: { color: '#C0C0C0', label: '🥈' },
  3: { color: '#CD7F32', label: '🥉' },
};

function TrendingRow({ token, isMock }: { token: TrendingToken; isMock: boolean }) {
  const changeColor = token.priceChange24h >= 0 ? '#00ff88' : '#ff3b5c';
  const changeSign = token.priceChange24h >= 0 ? '▲' : '▼';
  const rankStyle = RANK_STYLES[token.rank];

  return (
    <div
      className="flex items-center gap-4 px-4 py-3 rounded-lg transition-colors hover:bg-[#1a1f2e]"
      style={{ borderBottom: '1px solid #1e2230' }}
    >
      {/* Rank */}
      <div className="flex items-center justify-center w-8 shrink-0">
        {rankStyle ? (
          <span className="text-lg leading-none">{rankStyle.label}</span>
        ) : (
          <span
            className="text-sm tabular-nums"
            style={{ color: '#4a5568', fontFamily: 'var(--font-space-mono), monospace' }}
          >
            {token.rank}
          </span>
        )}
      </div>

      {/* Safety ring */}
      <SafetyRing score={token.safetyScore} size={48} />

      {/* Token info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span
            className="font-bold text-sm"
            style={{ color: '#e2e8f0', fontFamily: 'var(--font-space-mono), monospace' }}
          >
            {token.symbol}
          </span>
          <span className="text-xs truncate" style={{ color: '#718096' }}>
            {token.name}
          </span>
        </div>
        <div
          className="text-xs mt-0.5 truncate"
          style={{ color: '#4a5568', fontFamily: 'var(--font-space-mono), monospace' }}
        >
          {truncateAddress(token.address)}
        </div>
      </div>

      {/* Sparkline — skip for mock data */}
      <div className="hidden lg:block shrink-0">
        {!isMock && <Sparkline address={token.address} positive={token.priceChange24h >= 0} />}
      </div>

      {/* Price */}
      <div className="hidden md:flex flex-col items-end shrink-0">
        <span
          className="text-sm font-bold tabular-nums"
          style={{ color: '#e2e8f0', fontFamily: 'var(--font-space-mono), monospace' }}
        >
          {formatPrice(token.price)}
        </span>
        <span className="text-xs" style={{ color: '#718096' }}>price</span>
      </div>

      {/* 24h change */}
      <div className="flex flex-col items-end shrink-0 min-w-[70px]">
        <span
          className="text-sm font-bold tabular-nums"
          style={{ color: changeColor, fontFamily: 'var(--font-space-mono), monospace' }}
        >
          {changeSign} {Math.abs(token.priceChange24h).toFixed(2)}%
        </span>
        <span className="text-xs" style={{ color: '#718096' }}>
          {formatVolume(token.volume24h)}
        </span>
      </div>

      {/* Safety badge */}
      <div className="hidden sm:flex shrink-0">
        <span
          className="text-xs px-2 py-0.5 rounded"
          style={{
            color: safetyColor(token.safetyScore),
            backgroundColor: `${safetyColor(token.safetyScore)}20`,
            fontFamily: 'var(--font-space-mono), monospace',
          }}
        >
          {safetyLabel(token.safetyScore)}
        </span>
      </div>
    </div>
  );
}

export default function TrendingTab() {
  const [tokens, setTokens] = useState<TrendingToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isMock, setIsMock] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/trending');
        if (!res.ok) throw new Error('Failed to fetch');
        const json = await res.json();
        setTokens(json.tokens);
        setIsMock(json.isMock);
      } catch {
        setError('Failed to load trending tokens.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const topGainer = tokens.length > 0
    ? [...tokens].sort((a, b) => b.priceChange24h - a.priceChange24h)[0]
    : null;
  const totalVol = tokens.reduce((s, t) => s + t.volume24h, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <StatCard label="Tokens Tracked" value={`${tokens.length}`} accent="blue" />
        <StatCard
          label="Top Gainer"
          value={topGainer ? `${topGainer.symbol}` : '—'}
          sub={topGainer ? `+${topGainer.priceChange24h.toFixed(2)}%` : undefined}
          accent="green"
        />
        <StatCard label="Total Volume" value={formatVolume(totalVol)} accent="purple" />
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
          ⚡ Demo data — add BIRDEYE_API_KEY to .env.local for live data
        </div>
      )}

      <div
        className="rounded-lg overflow-hidden"
        style={{ backgroundColor: '#111318', border: '1px solid #1e2230' }}
      >
        {/* Column headers */}
        <div
          className="hidden sm:grid grid-cols-[40px_48px_1fr_120px_100px_90px_70px] gap-4 px-4 py-3 text-xs uppercase tracking-widest"
          style={{
            color: '#4a5568',
            fontFamily: 'var(--font-space-mono), monospace',
            borderBottom: '1px solid #1e2230',
          }}
        >
          <span>#</span>
          <span>Score</span>
          <span>Token</span>
          <span className="hidden lg:block">Chart</span>
          <span className="text-right">Price</span>
          <span className="text-right">24h Chg</span>
          <span className="text-right">Safety</span>
        </div>

        {loading ? (
          <TokenListSkeleton count={10} />
        ) : error ? (
          <div className="flex items-center justify-center h-40" style={{ color: '#ff3b5c' }}>
            <span style={{ fontFamily: 'var(--font-space-mono), monospace' }}>{error}</span>
          </div>
        ) : (
          tokens.map(token => <TrendingRow key={token.address} token={token} isMock={isMock} />)
        )}
      </div>
    </div>
  );
}
