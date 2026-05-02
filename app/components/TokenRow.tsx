'use client';

import SafetyRing from './SafetyRing';
import { formatPrice, formatVolume, truncateAddress, timeAgo } from '@/app/lib/utils';
import type { NewToken } from '@/app/lib/types';
import dynamic from 'next/dynamic';

const Sparkline = dynamic(() => import('./Sparkline'), { ssr: false, loading: () => <div className="skeleton rounded" style={{ width: 80, height: 32 }} /> });

interface TokenRowProps {
  token: NewToken;
  rank?: number;
  index?: number;
  isMock?: boolean;
}

export default function TokenRow({ token, rank, index = 0, isMock = false }: TokenRowProps) {
  const changeColor = token.priceChange24h >= 0 ? '#00ff88' : '#ff3b5c';
  const changeSign = token.priceChange24h >= 0 ? '▲' : '▼';

  return (
    <div
      className="flex items-center gap-4 px-4 py-3 rounded-lg transition-colors hover:bg-[#1a1f2e]"
      style={{ borderBottom: '1px solid #1e2230' }}
    >
      {rank !== undefined && (
        <span
          className="w-6 text-center text-sm shrink-0"
          style={{ color: '#4a5568', fontFamily: 'var(--font-space-mono), monospace' }}
        >
          {rank}
        </span>
      )}

      <SafetyRing score={token.safetyScore} size={52} />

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

      <div className="hidden sm:flex flex-col items-end shrink-0">
        <span
          className="text-sm font-bold"
          style={{ color: '#e2e8f0', fontFamily: 'var(--font-space-mono), monospace' }}
        >
          {formatPrice(token.price)}
        </span>
        <span className="text-xs" style={{ color: '#718096' }}>
          {timeAgo(token.createdAt)}
        </span>
      </div>

      <div className="flex flex-col items-end shrink-0 min-w-[70px]">
        <span
          className="text-sm font-bold"
          style={{ color: changeColor, fontFamily: 'var(--font-space-mono), monospace' }}
        >
          {changeSign} {Math.abs(token.priceChange24h).toFixed(2)}%
        </span>
        <span className="text-xs" style={{ color: '#718096' }}>
          {formatVolume(token.volume24h)}
        </span>
      </div>

      {/* Sparkline — skip for mock data (no real price history) and rows beyond 4 */}
      <div className="hidden lg:block shrink-0">
        {!isMock && index < 4 && <Sparkline address={token.address} positive={token.priceChange24h >= 0} index={index} />}
      </div>

      {/* Security badges + holder count */}
      <div className="hidden md:flex flex-col items-end gap-1 shrink-0 min-w-[60px]">
        <div className="flex gap-1">
          {token.mintAuthority && (
            <span
              className="text-xs px-1.5 py-0.5 rounded"
              style={{ backgroundColor: 'rgba(255,59,92,0.15)', color: '#ff3b5c', fontFamily: 'var(--font-space-mono), monospace' }}
            >
              MINT
            </span>
          )}
          {token.freezeAuthority && (
            <span
              className="text-xs px-1.5 py-0.5 rounded"
              style={{ backgroundColor: 'rgba(245,166,35,0.15)', color: '#f5a623', fontFamily: 'var(--font-space-mono), monospace' }}
            >
              FREEZE
            </span>
          )}
        </div>
        {token.holderCount > 0 && (
          <span className="text-xs" style={{ color: '#4a5568', fontFamily: 'var(--font-space-mono), monospace' }}>
            {token.holderCount.toLocaleString()} holders
          </span>
        )}
      </div>
    </div>
  );
}
