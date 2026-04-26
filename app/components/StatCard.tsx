interface StatCardProps {
  label: string;
  value: string;
  sub?: string;
  accent?: 'green' | 'red' | 'amber' | 'blue' | 'purple' | 'default';
}

const accentColors = {
  green:  '#00ff88',
  red:    '#ff3b5c',
  amber:  '#f5a623',
  blue:   '#4da8ff',
  purple: '#a78bfa',
  default: '#e2e8f0',
};

export default function StatCard({ label, value, sub, accent = 'default' }: StatCardProps) {
  const color = accentColors[accent];

  return (
    <div
      className="flex flex-col gap-1 rounded-lg p-4"
      style={{ backgroundColor: '#111318', border: '1px solid #1e2230' }}
    >
      <span
        className="text-xs uppercase tracking-widest"
        style={{ color: '#718096', fontFamily: 'var(--font-space-mono), monospace' }}
      >
        {label}
      </span>
      <span
        className="text-2xl font-bold leading-none"
        style={{ color, fontFamily: 'var(--font-space-mono), monospace' }}
      >
        {value}
      </span>
      {sub && (
        <span
          className="text-xs"
          style={{ color: '#718096', fontFamily: 'var(--font-space-mono), monospace' }}
        >
          {sub}
        </span>
      )}
    </div>
  );
}
