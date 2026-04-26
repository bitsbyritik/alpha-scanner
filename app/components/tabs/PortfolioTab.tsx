'use client';

import { useState, useCallback } from 'react';
import SafetyRing from '../SafetyRing';
import { formatPrice, formatUsd, truncateAddress, safetyColor, safetyLabel } from '../../lib/utils';

interface PortfolioToken {
  address: string;
  symbol: string;
  name: string;
  balance: number;
  usdValue: number;
  price: number;
  priceChange24h: number;
  safetyScore: number | null;
  mintAuthority: boolean;
  freezeAuthority: boolean;
}

const PRESET_WALLETS = [
  { label: 'Demo wallet', address: 'HN7cABqLq46Es1jh92dQQisAq662SmxELLLsHHe4YWrH' },
];

export default function PortfolioTab() {
  const [wallet, setWallet] = useState('');
  const [tokens, setTokens] = useState<PortfolioToken[]>([]);
  const [loading, setLoading] = useState(false);
  const [isMock, setIsMock] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState('');

  const totalValue = tokens.reduce((sum, t) => sum + t.usdValue, 0);
  const riskTokens = tokens.filter(t => (t.safetyScore ?? 100) < 40);
  const avgSafety = tokens.length
    ? Math.round(tokens.reduce((s, t) => s + (t.safetyScore ?? 70), 0) / tokens.length)
    : null;

  const load = useCallback(async (addr: string) => {
    if (!addr.trim()) return;
    setLoading(true);
    setError('');
    setHasLoaded(false);
    try {
      const res = await fetch(`/api/portfolio?wallet=${addr.trim()}`);
      const data = await res.json();
      if (data.error) { setError(data.error); return; }
      setTokens(data.tokens);
      setIsMock(data.isMock);
      setHasLoaded(true);
    } catch {
      setError('Failed to load portfolio. Check wallet address and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <div className="flex flex-col gap-4">
      {/* Wallet input */}
      <div
        className="rounded-xl p-4"
        style={{ backgroundColor: '#111318', border: '1px solid #1e2230' }}
      >
        <div className="flex gap-2 mb-3">
          <input
            type="text"
            value={wallet}
            onChange={e => setWallet(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && load(wallet)}
            placeholder="Enter Solana wallet address..."
            className="flex-1 px-3 py-2 rounded-lg outline-none text-sm"
            style={{
              backgroundColor: '#0a0c10',
              border: '1px solid #1e2230',
              color: '#e2e8f0',
              fontFamily: 'var(--font-space-mono), monospace',
              fontSize: '0.75rem',
            }}
          />
          <button
            onClick={() => load(wallet)}
            disabled={loading || !wallet.trim()}
            className="px-4 py-2 rounded-lg font-bold text-sm transition-all"
            style={{
              backgroundColor: wallet.trim() && !loading ? '#a78bfa' : '#1e2230',
              color: wallet.trim() && !loading ? '#0a0c10' : '#4a5568',
              fontFamily: 'var(--font-space-mono), monospace',
              fontSize: '0.75rem',
              cursor: wallet.trim() && !loading ? 'pointer' : 'not-allowed',
            }}
          >
            {loading ? 'Loading…' : 'Analyze'}
          </button>
        </div>

        <div className="flex gap-2 flex-wrap">
          {PRESET_WALLETS.map(p => (
            <button
              key={p.address}
              onClick={() => { setWallet(p.address); load(p.address); }}
              className="px-2 py-1 rounded text-xs"
              style={{
                backgroundColor: '#0a0c10',
                border: '1px solid #1e2230',
                color: '#718096',
                fontFamily: 'var(--font-space-mono), monospace',
                fontSize: '0.65rem',
                cursor: 'pointer',
              }}
            >
              → {p.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div
          className="rounded-xl px-4 py-3 text-sm"
          style={{ backgroundColor: '#1a0a0a', border: '1px solid #ff3b5c', color: '#ff3b5c', fontFamily: 'var(--font-space-mono), monospace', fontSize: '0.75rem' }}
        >
          {error}
        </div>
      )}

      {/* Loading skeletons */}
      {loading && (
        <div className="flex flex-col gap-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="skeleton rounded-xl" style={{ height: '64px' }} />
          ))}
        </div>
      )}

      {/* Portfolio summary */}
      {hasLoaded && !loading && (
        <>
          {isMock && (
            <div
              className="rounded-xl px-4 py-2 text-xs"
              style={{ backgroundColor: '#1a1000', border: '1px solid #f5a623', color: '#f5a623', fontFamily: 'var(--font-space-mono), monospace' }}
            >
              Demo data — add BIRDEYE_API_KEY for real portfolio analysis
            </div>
          )}

          {/* Stats bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'TOTAL VALUE', value: formatUsd(totalValue) },
              { label: 'TOKENS', value: String(tokens.length) },
              { label: 'AVG SAFETY', value: avgSafety !== null ? `${avgSafety}/100` : '—', danger: avgSafety !== null && avgSafety < 60 },
              { label: 'RISKY', value: String(riskTokens.length), danger: riskTokens.length > 0 },
            ].map(s => (
              <div
                key={s.label}
                className="rounded-xl px-4 py-3"
                style={{ backgroundColor: '#111318', border: `1px solid ${s.danger ? '#ff3b5c' : '#1e2230'}` }}
              >
                <div style={{ color: '#4a5568', fontSize: '0.6rem', fontFamily: 'var(--font-space-mono), monospace', marginBottom: '4px' }}>{s.label}</div>
                <div style={{ color: s.danger ? '#ff3b5c' : '#e2e8f0', fontSize: '1rem', fontFamily: 'var(--font-space-mono), monospace', fontWeight: 700 }}>{s.value}</div>
              </div>
            ))}
          </div>

          {/* Token list */}
          <div className="flex flex-col gap-2">
            {tokens.map(token => {
              const positive = token.priceChange24h >= 0;
              const scoreColor = safetyColor(token.safetyScore ?? 0);
              return (
                <div
                  key={token.address}
                  className="rounded-xl px-4 py-3 flex items-center gap-4"
                  style={{ backgroundColor: '#111318', border: '1px solid #1e2230' }}
                >
                  <SafetyRing score={token.safetyScore ?? 0} size={44} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span style={{ color: '#e2e8f0', fontFamily: 'var(--font-space-mono), monospace', fontWeight: 700, fontSize: '0.85rem' }}>{token.symbol}</span>
                      <span style={{ color: '#4a5568', fontSize: '0.65rem', fontFamily: 'var(--font-space-mono), monospace' }}>{truncateAddress(token.address)}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                      <span style={{ color: '#718096', fontSize: '0.7rem', fontFamily: 'var(--font-space-mono), monospace' }}>{token.name}</span>
                      {token.mintAuthority && (
                        <span className="px-1.5 py-0.5 rounded text-xs" style={{ backgroundColor: '#2d0a0a', color: '#ff3b5c', fontSize: '0.6rem' }}>MINT ON</span>
                      )}
                      {token.freezeAuthority && (
                        <span className="px-1.5 py-0.5 rounded text-xs" style={{ backgroundColor: '#2d1a00', color: '#f5a623', fontSize: '0.6rem' }}>FREEZE ON</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div style={{ color: '#e2e8f0', fontFamily: 'var(--font-space-mono), monospace', fontSize: '0.85rem', fontWeight: 700 }}>
                      {formatUsd(token.usdValue)}
                    </div>
                    <div className="flex items-center justify-end gap-2 mt-0.5">
                      <span style={{ color: '#718096', fontSize: '0.65rem', fontFamily: 'var(--font-space-mono), monospace' }}>{formatPrice(token.price)}</span>
                      <span style={{ color: positive ? '#00ff88' : '#ff3b5c', fontSize: '0.65rem', fontFamily: 'var(--font-space-mono), monospace' }}>
                        {positive ? '▲' : '▼'}{Math.abs(token.priceChange24h).toFixed(2)}%
                      </span>
                    </div>
                    <div style={{ color: scoreColor, fontSize: '0.6rem', fontFamily: 'var(--font-space-mono), monospace', marginTop: '2px' }}>
                      {safetyLabel(token.safetyScore ?? 0)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {!hasLoaded && !loading && !error && (
        <div
          className="rounded-xl px-6 py-12 text-center"
          style={{ backgroundColor: '#111318', border: '1px solid #1e2230' }}
        >
          <div style={{ color: '#2d3748', fontSize: '2rem', marginBottom: '12px' }}>◎</div>
          <p style={{ color: '#4a5568', fontFamily: 'var(--font-space-mono), monospace', fontSize: '0.8rem' }}>
            Enter a Solana wallet address to analyze its portfolio risk
          </p>
        </div>
      )}
    </div>
  );
}
