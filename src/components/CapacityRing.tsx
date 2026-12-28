interface CapacityRingProps {
  percent: number;
  label: string;
  sublabel: string;
  amber?: boolean;
}

export function CapacityRing({ percent, label, sublabel, amber = false }: CapacityRingProps) {
  const safe = Math.max(0, Math.min(100, Math.round(percent)));
  const size = 148;
  const stroke = 14;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - safe / 100);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`${label}: ${safe} percent`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e2f2ef"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={amber ? '#F2A33A' : '#19C3B1'}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 520ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
        <text
          x="50%"
          y="48%"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="28"
          fontWeight="800"
          fill="#10262B"
          className="tabular"
        >
          {safe}%
        </text>
        <text
          x="50%"
          y="64%"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="10.5"
          fontWeight="700"
          fill="#688288"
        >
          {label}
        </text>
      </svg>
      <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink-muted)', textAlign: 'center' }}>
        {sublabel}
      </div>
    </div>
  );
}
