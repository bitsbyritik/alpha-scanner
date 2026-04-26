'use client';

import { useState, useEffect } from 'react';
import StatCard from '../StatCard';
import { formatUsd, truncateAddress, timeAgo } from '@/app/lib/utils';
import type { WhaleTransaction, WhaleStats } from '@/app/lib/types';

function WhaleTxRow({ tx }: { tx: WhaleTransaction }) {
  const isBuy = tx.type === 'BUY';
  const typeColor = isBuy ? '#00ff88' : '#ff3b5c';
  const typeBg = isBuy ? 'rgba(0,255,136,0.12)' : 'rgba(255,59,92,0.12)';

  return (
    <div
      className="flex items-center gap-4 px-4 py-3 rounded-lg transition-colors hover:bg-[#1a1f2e]"
      style={{ borderBottom: '1px solid #1e2230' }}
    >
      {/* Type badge */}
      <span
        className="text-xs font-bold px-2.5 py-1 rounded shrink-0 w-14 text-center"
        style={{
          color: typeColor,
          backgroundColor: typeBg,
          fontFamily: 'var(--font-space-mono), monospace',
        }}
      >
        {tx.type}
      </span>

      {/* Wallet */}
      <div className="flex-1 min-w-0">
        <div
          className="text-sm font-bold truncate"
          style={{ color: '#e2e8f0', fontFamily: 'var(--font-space-mono), monospace' }}
        >
          {tx.walletLabel}
        </div>
        <div
          className="text-xs truncate mt-0.5"
          style={{ color: '#4a5568', fontFamily: 'var(--font-space-mono), monospace' }}
        >
          {truncateAddress(tx.wallet)}
        </div>
      </div>

      {/* Token */}
      <div className="hidden sm:flex flex-col items-end shrink-0">
        <span
          className="text-sm font-bold"
          style={{ color: '#a78bfa', fontFamily: 'var(--font-space-mono), monospace' }}
        >
          {tx.tokenSymbol}
        </span>
        <span className="text-xs" style={{ color: '#4a5568' }}>
          {truncateAddress(tx.tokenAddress, 3)}
        </span>
      </div>

      {/* Amount */}
      <div className="flex flex-col items-end shrink-0 min-w-[90px]">
        <span
          className="text-sm font-bold tabular-nums"
          style={{ color: typeColor, fontFamily: 'var(--font-space-mono), monospace' }}
        >
          {formatUsd(tx.usdAmount)}
        </span>
        <span className="text-xs" style={{ color: '#718096' }}>
          {timeAgo(tx.timestamp)}
        </span>
      </div>
    </div>
  );
}

function WhaleStatsSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {[1, 2, 3].map(i => (
        <div key={i} className="rounded-lg p-4" style={{ backgroundColor: '#111318', border: '1px solid #1e2230' }}>
          <div className="skeleton h-2 w-16 mb-3 rounded" />
          <div className="skeleton h-6 w-20 rounded" />
        </div>
      ))}
    </div>
  );
}

export default function WhaleTrackerTab() {
  const [txns, setTxns] = useState<WhaleTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isMock, setIsMock] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/whale-tracker');
        if (!res.ok) throw new Error('Failed to fetch');
        const json = await res.json();
        setTxns(json.transactions);
        setIsMock(json.isMock);
      } catch {
        setError('Failed to load whale transactions.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const stats: WhaleStats = {
    totalTxns: txns.length,
    buyPressure: txns.length > 0
      ? Math.round(txns.filter(t => t.type === 'BUY').length / txns.length * 100)
      : 0,
    largestMove: txns.length > 0 ? Math.max(...txns.map(t => t.usdAmount)) : 0,
  };

  return (
    <div className="flex flex-col gap-6">
      {loading ? (
        <WhaleStatsSkeleton />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <StatCard label="Large Txns" value={`${stats.totalTxns}`} sub="token swap activity" accent="blue" />
          <StatCard
            label="Buy Pressure"
            value={`${stats.buyPressure}%`}
            sub={`${txns.filter(t => t.type === 'BUY').length} buys vs ${txns.filter(t => t.type === 'SELL').length} sells`}
            accent={stats.buyPressure >= 50 ? 'green' : 'red'}
          />
          <StatCard label="Largest Move" value={formatUsd(stats.largestMove)} accent="amber" />
        </div>
      )}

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
          ⚡ Demo data — add BIRDEYE_API_KEY to .env.local for live whale data
        </div>
      )}

      <div className="flex items-center gap-2">
        <div className="h-px flex-1" style={{ backgroundColor: '#1e2230' }} />
        <span
          className="text-xs uppercase tracking-widest px-2"
          style={{ color: '#4a5568', fontFamily: 'var(--font-space-mono), monospace' }}
        >
          Recent Large Transactions
        </span>
        <div className="h-px flex-1" style={{ backgroundColor: '#1e2230' }} />
      </div>

      <div
        className="rounded-lg overflow-hidden"
        style={{ backgroundColor: '#111318', border: '1px solid #1e2230' }}
      >
        {/* Column headers */}
        <div
          className="hidden sm:grid grid-cols-[64px_1fr_100px_100px] gap-4 px-4 py-3 text-xs uppercase tracking-widest"
          style={{
            color: '#4a5568',
            fontFamily: 'var(--font-space-mono), monospace',
            borderBottom: '1px solid #1e2230',
          }}
        >
          <span>Type</span>
          <span>Wallet</span>
          <span className="text-right">Token</span>
          <span className="text-right">USD Value</span>
        </div>

        {loading ? (
          <div className="flex flex-col">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-4 py-3" style={{ borderBottom: '1px solid #1e2230' }}>
                <div className="skeleton h-6 w-14 rounded" />
                <div className="flex-1 flex flex-col gap-2">
                  <div className="skeleton h-3 w-24 rounded" />
                  <div className="skeleton h-2 w-32 rounded" />
                </div>
                <div className="skeleton h-5 w-20 rounded" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-40" style={{ color: '#ff3b5c' }}>
            <span style={{ fontFamily: 'var(--font-space-mono), monospace' }}>{error}</span>
          </div>
        ) : txns.length === 0 ? (
          <div className="flex items-center justify-center h-40" style={{ color: '#4a5568' }}>
            <span style={{ fontFamily: 'var(--font-space-mono), monospace' }}>No whale activity detected</span>
          </div>
        ) : (
          txns.map((tx, i) => <WhaleTxRow key={`${tx.wallet}-${tx.timestamp}-${i}`} tx={tx} />)
        )}
      </div>

      <p
        className="text-xs text-center"
        style={{ color: '#2d3748', fontFamily: 'var(--font-space-mono), monospace' }}
      >
        Monitoring large swaps on SOL · BONK · JUP · ORCA via Birdeye token trade data
      </p>
    </div>
  );
}
