import type { AlphaSignal, SignalType } from '@/app/lib/types';
import { timeAgo } from '@/app/lib/utils';
import ShareButton from './ShareButton';

const SIGNAL_CONFIG: Record<SignalType, { label: string; color: string; bg: string }> = {
  BREAKOUT:    { label: 'BREAKOUT',    color: '#4da8ff', bg: 'rgba(77,168,255,0.12)'   },
  WHALE_IN:    { label: 'WHALE IN',    color: '#00ff88', bg: 'rgba(0,255,136,0.12)'    },
  NEW_LISTING: { label: 'NEW LISTING', color: '#a78bfa', bg: 'rgba(167,139,250,0.12)'  },
  DUMP_ALERT:  { label: 'DUMP ALERT',  color: '#ff3b5c', bg: 'rgba(255,59,92,0.12)'    },
};

function ConvictionBar({ value }: { value: number }) {
  const color = value >= 80 ? '#00ff88' : value >= 60 ? '#f5a623' : '#ff3b5c';
  return (
    <div className="flex items-center gap-2">
      <div className="w-20 h-1.5 rounded-full" style={{ backgroundColor: '#1e2230' }}>
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${value}%`, backgroundColor: color }}
        />
      </div>
      <span
        className="text-xs tabular-nums"
        style={{ color, fontFamily: 'var(--font-space-mono), monospace', minWidth: '28px' }}
      >
        {value}
      </span>
    </div>
  );
}

function buildTweetText(signal: AlphaSignal): string {
  const EMOJI: Record<SignalType, string> = {
    BREAKOUT: '🚀', WHALE_IN: '🐋', NEW_LISTING: '✨', DUMP_ALERT: '🔴',
  };
  return `${EMOJI[signal.type]} ${signal.type} — $${signal.tokenSymbol}\nConviction: ${signal.conviction}/100\n${signal.description}\n\n#Solana #BirdeyeAPI via @birdeye_data Alpha Scanner`;
}

interface SignalFeedProps {
  signals: AlphaSignal[];
  maxHeight?: number;
}

export default function SignalFeed({ signals, maxHeight = 480 }: SignalFeedProps) {
  if (signals.length === 0) {
    return (
      <div className="flex items-center justify-center h-40" style={{ color: '#4a5568' }}>
        <span style={{ fontFamily: 'var(--font-space-mono), monospace' }}>No signals detected</span>
      </div>
    );
  }

  return (
    <div className="overflow-y-auto flex flex-col gap-2 pr-1" style={{ maxHeight }}>
      {signals.map((signal, i) => {
        const cfg = SIGNAL_CONFIG[signal.type];
        return (
          <div
            key={signal.id}
            className="flex flex-col gap-2 rounded-lg p-3 transition-opacity hover:opacity-90"
            style={{
              backgroundColor: cfg.bg,
              border: `1px solid ${cfg.color}22`,
              animation: `slideIn 0.3s ease-out ${Math.min(i * 0.05, 0.4)}s both`,
            }}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span
                  className="text-xs font-bold px-2 py-0.5 rounded"
                  style={{
                    color: cfg.color,
                    backgroundColor: `${cfg.color}22`,
                    fontFamily: 'var(--font-space-mono), monospace',
                  }}
                >
                  {cfg.label}
                </span>
                <span
                  className="font-bold text-sm"
                  style={{ color: '#e2e8f0', fontFamily: 'var(--font-space-mono), monospace' }}
                >
                  {signal.tokenSymbol}
                </span>
                <span className="text-xs" style={{ color: '#718096' }}>
                  {signal.token}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs" style={{ color: '#4a5568', fontFamily: 'var(--font-space-mono), monospace' }}>
                  {timeAgo(signal.timestamp)}
                </span>
                <ShareButton
                  text={buildTweetText(signal)}
                  className="px-2 py-0.5 rounded text-xs transition-colors"
                  style={{
                    backgroundColor: '#1e2230',
                    color: '#718096',
                    border: '1px solid #2d3748',
                    fontSize: '0.6rem',
                  }}
                  label="𝕏"
                />
              </div>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: '#a0aec0' }}>
              {signal.description}
            </p>

            <div className="flex items-center justify-between">
              <span className="text-xs" style={{ color: '#718096', fontFamily: 'var(--font-space-mono), monospace' }}>
                CONVICTION
              </span>
              <ConvictionBar value={signal.conviction} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
