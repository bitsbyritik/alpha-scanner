'use client';

export default function LiveBadge() {
  return (
    <div className="flex items-center gap-2">
      <div className="relative flex items-center justify-center w-3 h-3">
        <span
          className="absolute inline-flex w-full h-full rounded-full bg-safe opacity-75 animate-ring"
          style={{ backgroundColor: '#00ff88' }}
        />
        <span
          className="relative inline-flex w-2 h-2 rounded-full animate-live"
          style={{ backgroundColor: '#00ff88' }}
        />
      </div>
      <span
        className="text-xs font-bold tracking-widest"
        style={{ color: '#00ff88', fontFamily: 'var(--font-space-mono), monospace' }}
      >
        LIVE
      </span>
    </div>
  );
}
