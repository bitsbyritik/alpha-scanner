'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import TokenRow from '../TokenRow';
import StatCard from '../StatCard';
import { TokenListSkeleton } from '../skeletons/TokenRowSkeleton';
import { formatVolume } from '@/app/lib/utils';
import type { NewToken } from '@/app/lib/types';

type Filter = 'all' | 'safe' | 'gainers' | 'new';

const PAGE_SIZE = 10;

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all',     label: 'All' },
  { id: 'safe',    label: 'Safe Only ≥70' },
  { id: 'gainers', label: 'Top Gainers' },
  { id: 'new',     label: 'Just Listed' },
];

// Filters that share the same API bank (safe re-uses volume data).
type Bank = 'volume' | 'gainers' | 'new';
const FILTER_BANK: Record<Filter, Bank> = {
  all:     'volume',
  safe:    'volume',
  gainers: 'gainers',
  new:     'new',
};
const BANK_FILTER_PARAM: Record<Bank, Filter> = {
  volume:  'all',
  gainers: 'gainers',
  new:     'new',
};

interface BankState {
  tokens: NewToken[];
  hasMore: boolean;
  endpointLabel: string;
  nextOffset: number;
}

const emptyBank = (): BankState => ({ tokens: [], hasMore: true, endpointLabel: '', nextOffset: 0 });

export default function NewTokenRadar() {
  const [banks, setBanks] = useState<Record<Bank, BankState>>({
    volume:  emptyBank(),
    gainers: emptyBank(),
    new:     emptyBank(),
  });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(0);
  const [isMock, setIsMock] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  // Prevent duplicate in-flight fetches per bank.
  const inflight = useRef<Partial<Record<Bank, boolean>>>({});

  const fetchBank = useCallback(async (bank: Bank, offset: number, replace: boolean) => {
    if (inflight.current[bank]) return;
    inflight.current[bank] = true;
    try {
      const filterParam = BANK_FILTER_PARAM[bank];
      const res = await fetch(`/api/new-listings?filter=${filterParam}&offset=${offset}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      const incoming: NewToken[] = json.tokens ?? [];
      setBanks(prev => ({
        ...prev,
        [bank]: {
          tokens:        replace ? incoming : [...prev[bank].tokens, ...incoming],
          hasMore:       json.hasMore ?? false,
          endpointLabel: json.endpointLabel ?? '',
          nextOffset:    offset + incoming.length,
        },
      }));
      setIsMock(json.isMock ?? false);
      setLastRefresh(new Date());
      setError(null);
    } catch {
      setError('Failed to load tokens. Retrying…');
    } finally {
      inflight.current[bank] = false;
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  // Load the initial volume bank on mount.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    fetchBank('volume', 0, true);
  }, [fetchBank]);

  // When switching to gainers/new, fetch their bank if it's empty.
  useEffect(() => {
    const bank = FILTER_BANK[filter];
    if (bank !== 'volume' && banks[bank].tokens.length === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(true);
      fetchBank(bank, 0, true);
    }
    setPage(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  // 30s auto-refresh — only refreshes the currently visible bank.
  useEffect(() => {
    const id = setInterval(() => {
      const bank = FILTER_BANK[filter];
      fetchBank(bank, 0, true);
      setPage(0);
    }, 30_000);
    return () => clearInterval(id);
  }, [filter, fetchBank]);

  const activeBank = banks[FILTER_BANK[filter]];

  // 'safe' is purely client-side: filter the volume bank by score.
  const filtered = filter === 'safe'
    ? activeBank.tokens.filter(t => t.safetyScore >= 70)
    : activeBank.tokens;

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const visible = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const allTokens = banks.volume.tokens;
  const avgSafety = allTokens.length > 0
    ? Math.round(allTokens.reduce((s, t) => s + t.safetyScore, 0) / allTokens.length)
    : 0;
  const totalVolume = allTokens.reduce((s, t) => s + t.volume24h, 0);
  const safeCount  = allTokens.filter(t => t.safetyScore >= 70).length;

  function handlePrev() {
    setPage(p => Math.max(0, p - 1));
  }

  async function handleNext() {
    const nextPage = page + 1;
    if (nextPage >= totalPages && activeBank.hasMore) {
      setLoadingMore(true);
      const bank = FILTER_BANK[filter];
      await fetchBank(bank, activeBank.nextOffset, false);
    }
    setPage(nextPage);
  }

  const isLastPage = page >= totalPages - 1 && !activeBank.hasMore;

  const endpointLabel = filter === 'safe'
    ? `${activeBank.endpointLabel} (client filter)`
    : activeBank.endpointLabel;

  return (
    <div className="flex flex-col gap-6">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <StatCard label="Avg Safety" value={`${avgSafety}/100`} accent="green" />
        <StatCard label="Safe Tokens" value={`${safeCount}/${allTokens.length}`} sub="score ≥ 70" accent="blue" />
        <StatCard label="Total 24h Vol" value={formatVolume(totalVolume)} accent="purple" />
      </div>

      {/* Filter + refresh row */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 flex-wrap">
            {FILTERS.map(f => (
              <button
                key={f.id}
                onClick={() => { setFilter(f.id); }}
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
          {endpointLabel && (
            <span
              className="text-xs"
              style={{ color: '#4a5568', fontFamily: 'var(--font-space-mono), monospace' }}
            >
              {endpointLabel}
            </span>
          )}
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
          <TokenListSkeleton count={PAGE_SIZE} />
        ) : error ? (
          <div className="flex items-center justify-center h-40" style={{ color: '#ff3b5c' }}>
            <span style={{ fontFamily: 'var(--font-space-mono), monospace' }}>{error}</span>
          </div>
        ) : visible.length === 0 ? (
          <div className="flex items-center justify-center h-40" style={{ color: '#4a5568' }}>
            <span style={{ fontFamily: 'var(--font-space-mono), monospace' }}>No tokens match this filter</span>
          </div>
        ) : (
          visible.map((token, i) => (
            <TokenRow key={token.address} token={token} rank={page * PAGE_SIZE + i + 1} index={i} isMock={isMock} />
          ))
        )}
      </div>

      {/* Pagination */}
      {!loading && (visible.length > 0 || page > 0) && (
        <div className="flex items-center justify-between px-1">
          <button
            onClick={handlePrev}
            disabled={page === 0}
            className="px-3 py-1.5 rounded-md text-xs transition-colors"
            style={{
              fontFamily: 'var(--font-space-mono), monospace',
              backgroundColor: page === 0 ? '#0a0c10' : '#111318',
              color: page === 0 ? '#2d3748' : '#a78bfa',
              border: '1px solid #1e2230',
              cursor: page === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            ← Prev
          </button>

          <span className="text-xs" style={{ color: '#4a5568', fontFamily: 'var(--font-space-mono), monospace' }}>
            {loadingMore
              ? 'loading more…'
              : `#${page * PAGE_SIZE + 1}–${page * PAGE_SIZE + visible.length} · ${filtered.length}${activeBank.hasMore ? '+' : ''} tokens`
            }
          </span>

          <button
            onClick={handleNext}
            disabled={isLastPage || loadingMore}
            className="px-3 py-1.5 rounded-md text-xs transition-colors"
            style={{
              fontFamily: 'var(--font-space-mono), monospace',
              backgroundColor: isLastPage || loadingMore ? '#0a0c10' : '#111318',
              color: isLastPage || loadingMore ? '#2d3748' : '#a78bfa',
              border: '1px solid #1e2230',
              cursor: isLastPage || loadingMore ? 'not-allowed' : 'pointer',
            }}
          >
            Next →
          </button>
        </div>
      )}

      <p
        className="text-xs text-center"
        style={{ color: '#2d3748', fontFamily: 'var(--font-space-mono), monospace' }}
      >
        Auto-refreshes every 30s · Score: Birdeye /defi/token_security (GoPlus fallback)
      </p>
    </div>
  );
}
