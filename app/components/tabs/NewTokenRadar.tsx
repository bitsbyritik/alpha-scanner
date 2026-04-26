'use client';

import { useState, useEffect, useCallback } from 'react';
import TokenRow from '../TokenRow';
import StatCard from '../StatCard';
import { TokenListSkeleton } from '../skeletons/TokenRowSkeleton';
import { formatVolume } from '@/app/lib/utils';
import type { NewToken } from '@/app/lib/types';

type Filter = 'all' | 'safe' | 'hot' | 'new';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all',  label: 'All' },
  { id: 'safe', label: 'Safe Only ≥70' },
  { id: 'hot',  label: 'Hot Volume' },
  { id: 'new',  label: 'Just Listed' },
];

function applyFilter(tokens: NewToken[], filter: Filter): NewToken[] {
  switch (filter) {
    case 'safe':
      return tokens.filter(t => t.safetyScore >= 70);
    case 'hot':
      return [...tokens].sort((a, b) => b.volume24h - a.volume24h);
    case 'new':
      return tokens.filter(t => {
        const ageMs = Date.now() - new Date(t.createdAt).getTime();
        return ageMs < 3 * 3600 * 1000;
      });
    default:
      return tokens;
  }
}

export default function NewTokenRadar() {
  const [tokens, setTokens] = useState<NewToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [isMock, setIsMock] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/new-listings');
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setTokens(json.tokens);
      setIsMock(json.isMock);
      setLastRefresh(new Date());
      setError(null);
    } catch {
      setError('Failed to load new listings. Retrying…');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData();
    const id = setInterval(fetchData, 30_000);
    return () => clearInterval(id);
  }, [fetchData]);

  const visible = applyFilter(tokens, filter);
  const avgSafety = tokens.length > 0
    ? Math.round(tokens.reduce((s, t) => s + t.safetyScore, 0) / tokens.length)
    : 0;
  const totalVolume = tokens.reduce((s, t) => s + t.volume24h, 0);
  const safeCount = tokens.filter(t => t.safetyScore >= 70).length;

  return (
    <div className="flex flex-col gap-6">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <StatCard label="Avg Safety" value={`${avgSafety}/100`} accent="green" />
        <StatCard label="Safe Tokens" value={`${safeCount}/${tokens.length}`} sub="score ≥ 70" accent="blue" />
        <StatCard label="Total 24h Vol" value={formatVolume(totalVolume)} accent="purple" />
      </div>

      {/* Header row */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          {FILTERS.map(f => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className="text-xs px-3 py-1.5 rounded-md transition-colors"
              style={{
                fontFamily: 'var(--font-space-mono), monospace',
                backgroundColor: filter === f.id ? '#a78bfa' : '#111318',
                color: filter === f.id ? '#0a0c10' : '#718096',
                border: `1px solid ${filter === f.id ? '#a78bfa' : '#1e2230'}`,
                cursor: 'pointer',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {isMock && (
            <span
              className="text-xs px-2 py-0.5 rounded"
              style={{
                backgroundColor: 'rgba(245,166,35,0.15)',
                color: '#f5a623',
                fontFamily: 'var(--font-space-mono), monospace',
              }}
            >
              DEMO DATA
            </span>
          )}
          {lastRefresh && (
            <span className="text-xs" style={{ color: '#4a5568', fontFamily: 'var(--font-space-mono), monospace' }}>
              refreshed {lastRefresh.toISOString().slice(11, 19)} UTC
            </span>
          )}
        </div>
      </div>

      {/* Column headers */}
      <div
        className="hidden sm:grid grid-cols-[48px_1fr_100px_90px_100px] gap-4 px-4 pb-2 text-xs uppercase tracking-widest"
        style={{ color: '#4a5568', fontFamily: 'var(--font-space-mono), monospace', borderBottom: '1px solid #1e2230' }}
      >
        <span>Score</span>
        <span>Token</span>
        <span className="text-right">Price</span>
        <span className="text-right">24h</span>
        <span className="text-right">Volume</span>
      </div>

      {/* Token list */}
      <div
        className="rounded-lg overflow-hidden"
        style={{ backgroundColor: '#111318', border: '1px solid #1e2230' }}
      >
        {loading ? (
          <TokenListSkeleton count={8} />
        ) : error ? (
          <div className="flex items-center justify-center h-40" style={{ color: '#ff3b5c' }}>
            <span style={{ fontFamily: 'var(--font-space-mono), monospace' }}>{error}</span>
          </div>
        ) : visible.length === 0 ? (
          <div className="flex items-center justify-center h-40" style={{ color: '#4a5568' }}>
            <span style={{ fontFamily: 'var(--font-space-mono), monospace' }}>
              No tokens match this filter
            </span>
          </div>
        ) : (
          visible.map((token, i) => (
            <TokenRow key={token.address} token={token} rank={i + 1} />
          ))
        )}
      </div>

      <p
        className="text-xs text-center"
        style={{ color: '#2d3748', fontFamily: 'var(--font-space-mono), monospace' }}
      >
        Auto-refreshes every 30s · Safety score: -30 mint auth, -20 freeze auth, +up to 30 holder bonus
      </p>
    </div>
  );
}
