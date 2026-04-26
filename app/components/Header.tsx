'use client';

import { useState, useEffect } from 'react';
import LiveBadge from './LiveBadge';
import ShareButton from './ShareButton';

interface HeaderProps {
  onRefreshAll?: () => void;
  onOpenAlerts?: () => void;
}

const TOP_SIGNAL_TWEET =
  '⚡ Alpha Scanner: Real-time Solana breakout signals, whale tracker & new token radar — powered by @birdeye_data Data API. #Solana #BirdeyeAPI #DeFi';

export default function Header({ onRefreshAll, onOpenAlerts }: HeaderProps) {
  const [utcTime, setUtcTime] = useState('');

  useEffect(() => {
    const tick = () => setUtcTime(new Date().toISOString().slice(11, 19));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <header
      className="sticky top-0 z-50 border-b"
      style={{
        backgroundColor: 'rgba(10,12,16,0.85)',
        backdropFilter: 'blur(16px)',
        borderColor: '#1e2230',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
        {/* Logo */}
        <div className="flex flex-col leading-none">
          <span
            className="font-black text-xl sm:text-2xl tracking-tight"
            style={{
              fontFamily: 'var(--font-syne), Syne, sans-serif',
              color: '#e2e8f0',
              letterSpacing: '-0.02em',
            }}
          >
            ALPHA{' '}
            <span style={{ color: '#a78bfa' }}>SCANNER</span>
          </span>
          <span
            className="text-xs mt-0.5"
            style={{
              color: '#4a5568',
              fontFamily: 'var(--font-space-mono), monospace',
            }}
          >
            powered by Birdeye Data API
          </span>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2 sm:gap-4">
          <LiveBadge />

          {/* Share top signal */}
          <ShareButton
            text={TOP_SIGNAL_TWEET}
            label="𝕏 Share"
            className="hidden sm:flex items-center gap-1 px-3 py-1.5 rounded-lg transition-colors"
            style={{
              backgroundColor: '#111318',
              border: '1px solid #1e2230',
              color: '#718096',
              fontSize: '0.7rem',
            }}
          />

          {/* Refresh All */}
          {onRefreshAll && (
            <button
              onClick={onRefreshAll}
              className="hidden sm:flex items-center gap-1 px-3 py-1.5 rounded-lg transition-colors"
              style={{
                backgroundColor: '#111318',
                border: '1px solid #1e2230',
                color: '#718096',
                fontFamily: 'var(--font-space-mono), monospace',
                fontSize: '0.7rem',
                cursor: 'pointer',
              }}
              title="Refresh all panels"
            >
              ↻ Refresh
            </button>
          )}

          {/* Alerts gear */}
          {onOpenAlerts && (
            <button
              onClick={onOpenAlerts}
              className="flex items-center justify-center w-8 h-8 rounded-lg transition-colors"
              style={{
                backgroundColor: '#111318',
                border: '1px solid #1e2230',
                color: '#718096',
                cursor: 'pointer',
                fontSize: '0.9rem',
              }}
              title="Telegram alert settings"
            >
              ⚙
            </button>
          )}

          {utcTime && (
            <div className="hidden sm:flex flex-col items-end leading-none">
              <span
                className="text-sm tabular-nums"
                style={{ color: '#e2e8f0', fontFamily: 'var(--font-space-mono), monospace' }}
              >
                {utcTime}
              </span>
              <span
                className="text-xs"
                style={{ color: '#4a5568', fontFamily: 'var(--font-space-mono), monospace' }}
              >
                UTC
              </span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
