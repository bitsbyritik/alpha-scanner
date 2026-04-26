import { safetyColor } from '@/app/lib/utils';

interface SafetyRingProps {
  score: number;
  size?: number;
}

export default function SafetyRing({ score, size = 64 }: SafetyRingProps) {
  const r = 40;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - score / 100);
  const color = safetyColor(score);

  return (
    <div className="flex flex-col items-center gap-1">
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        aria-label={`Safety score: ${score}`}
      >
        {/* Track */}
        <circle
          cx="50" cy="50" r={r}
          fill="none"
          stroke="#1e2230"
          strokeWidth="10"
        />
        {/* Progress */}
        <circle
          cx="50" cy="50" r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 50 50)"
          style={{ transition: 'stroke-dashoffset 0.6s ease, stroke 0.3s ease' }}
        />
        {/* Score label */}
        <text
          x="50" y="50"
          dominantBaseline="middle"
          textAnchor="middle"
          fill={color}
          fontSize="22"
          fontWeight="700"
          fontFamily="'Space Mono', monospace"
        >
          {score}
        </text>
      </svg>
    </div>
  );
}
