import { formatMB, formatShortDate } from '../lib/format';
import type { ForecastDay } from '../types/datatank';

interface UsageBarChartProps {
  series: ForecastDay[];
  quotaMb: number;
}

export function UsageBarChart({ series, quotaMb }: UsageBarChartProps) {
  if (series.length === 0) {
    return (
      <div className="card-subtle" style={{ textAlign: 'center', padding: 32, color: 'var(--ink-muted)' }}>
        No settled days yet. Once at least one day settles, your 7-day chart appears here.
      </div>
    );
  }

  const maxVal = Math.max(quotaMb, ...series.map((d) => d.used_mb));
  const chartHeight = 190;
  const barWidth = 42;
  const gap = 26;
  const padX = 28;
  const width = padX * 2 + series.length * barWidth + (series.length - 1) * gap;
  const quotaY = chartHeight - (quotaMb / maxVal) * (chartHeight - 28) - 10;

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <svg
        viewBox={`0 0 ${width} ${chartHeight + 44}`}
        style={{ width: '100%', minWidth: Math.min(width, 460), height: 'auto', display: 'block' }}
        role="img"
        aria-label="Bar chart of daily mobile data used versus 2,048 MB daily quota"
      >
        {/* Quota reference line */}
        <line
          x1={10}
          y1={quotaY}
          x2={width - 10}
          y2={quotaY}
          stroke="#0B4F55"
          strokeWidth={1.5}
          strokeDasharray="5 5"
          opacity={0.55}
        />
        <text
          x={width - 12}
          y={quotaY - 6}
          textAnchor="end"
          fontSize="10.5"
          fontWeight="700"
          fill="#0B4F55"
        >
          Quota {formatMB(quotaMb)}
        </text>

        {series.map((day, i) => {
          const x = padX + i * (barWidth + gap);
          const usedH = Math.max(6, (day.used_mb / maxVal) * (chartHeight - 28));
          const usedY = chartHeight - usedH - 10;
          const savedH = Math.max(0, ((quotaMb - day.used_mb) / maxVal) * (chartHeight - 28));
          const savedY = usedY - savedH;

          return (
            <g key={day.usage_date}>
              {/* Saved headroom stacked on top */}
              {savedH > 0 && (
                <rect
                  x={x}
                  y={savedY}
                  width={barWidth}
                  height={savedH}
                  rx={6}
                  fill="#19C3B1"
                  opacity={0.35}
                />
              )}
              {/* Used bar */}
              <rect
                x={x}
                y={usedY}
                width={barWidth}
                height={usedH}
                rx={6}
                fill="#0B4F55"
              />
              <text
                x={x + barWidth / 2}
                y={Math.max(12, (savedH > 0 ? savedY : usedY) - 5)}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill="#456066"
              >
                {day.saved_mb > 0 ? `+${day.saved_mb}` : '0'}
              </text>
              <text
                x={x + barWidth / 2}
                y={chartHeight + 16}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="#10262B"
              >
                {formatShortDate(day.usage_date)}
              </text>
              <text
                x={x + barWidth / 2}
                y={chartHeight + 31}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="600"
                fill="#688288"
              >
                {day.used_mb} MB
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
