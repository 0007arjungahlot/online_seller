import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

export interface DataPoint {
  time: string;
  primary: number;
  secondary: number;
  rate?: number;
}

export interface RandomDataLineGraphProps {
  title?: string;
  subtitle?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  unit?: string;
}

function generateRandomPoints(count = 12, range = '24h'): DataPoint[] {
  const points: DataPoint[] = [];
  const hours = ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'];
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  
  const labels = range === '7d' || range === '30d' ? days : hours;
  
  let base1 = Math.floor(Math.random() * 4000) + 3000;
  let base2 = Math.floor(Math.random() * 2500) + 1500;

  for (let i = 0; i < count; i++) {
    // Random walk with drift
    const delta1 = Math.floor(Math.random() * 1200) - 500;
    const delta2 = Math.floor(Math.random() * 800) - 350;
    
    base1 = Math.max(1200, Math.min(9500, base1 + delta1));
    base2 = Math.max(800, Math.min(6500, base2 + delta2));

    points.push({
      time: labels[i % labels.length] || `T-${i}`,
      primary: base1,
      secondary: base2,
      rate: Math.round((base1 / (base1 + base2)) * 100),
    });
  }
  return points;
}

export function RandomDataLineGraph({
  title = 'Live Activity & Throughput',
  subtitle = 'Real-time telemetry stream and random workload distribution',
  primaryLabel = 'Active Workload',
  secondaryLabel = 'Background Jobs',
  unit = 'req/s',
}: RandomDataLineGraphProps): React.JSX.Element {
  const [range, setRange] = useState<'1h' | '24h' | '7d' | '30d'>('24h');
  const [seed, setSeed] = useState(0);

  const data = useMemo(() => {
    return generateRandomPoints(12, range);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, seed]);

  const stats = useMemo(() => {
    const totalPrimary = data.reduce((acc, d) => acc + d.primary, 0);
    const avg = Math.round(totalPrimary / (data.length || 1));
    const peak = Math.max(...data.map((d) => d.primary));
    return { avg, peak, totalPrimary };
  }, [data]);

  return (
    <div
      style={{
        backgroundColor: 'var(--color-card, #ffffff)',
        borderRadius: '12px',
        border: '1px solid var(--color-border, #e4e4e7)',
        padding: '24px',
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
        width: '100%',
      }}
    >
      {/* Header with Title & Controls */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          marginBottom: 20,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                display: 'inline-block',
                width: 8,
                height: 8,
                borderRadius: '50%',
                backgroundColor: 'var(--color-success, #22c55e)',
                boxShadow: '0 0 8px var(--color-success, #22c55e)',
              }}
            />
            <h3
              style={{
                margin: 0,
                fontSize: 16,
                fontWeight: 600,
                color: 'var(--color-foreground, #09090b)',
              }}
            >
              {title}
            </h3>
          </div>
          <p
            style={{
              margin: '4px 0 0',
              fontSize: 13,
              color: 'var(--color-muted-foreground, #71717a)',
            }}
          >
            {subtitle}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Time range selector */}
          <div
            style={{
              display: 'flex',
              backgroundColor: 'var(--color-muted, #f4f4f5)',
              padding: 3,
              borderRadius: 8,
            }}
          >
            {(['1h', '24h', '7d', '30d'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                style={{
                  padding: '4px 10px',
                  fontSize: 12,
                  fontWeight: 500,
                  borderRadius: 6,
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor:
                    range === r ? 'var(--color-card, #ffffff)' : 'transparent',
                  color:
                    range === r
                      ? 'var(--color-foreground, #09090b)'
                      : 'var(--color-muted-foreground, #71717a)',
                  boxShadow:
                    range === r ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                {r.toUpperCase()}
              </button>
            ))}
          </div>

          {/* Randomize button */}
          <button
            onClick={() => setSeed((s) => s + 1)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              fontSize: 12,
              fontWeight: 500,
              borderRadius: 8,
              border: '1px solid var(--color-border, #e4e4e7)',
              backgroundColor: 'var(--color-card, #ffffff)',
              color: 'var(--color-foreground, #09090b)',
              cursor: 'pointer',
              transition: 'background 0.15s ease',
            }}
            title="Generate new random line graph data"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
            </svg>
            Randomize Data
          </button>
        </div>
      </div>

      {/* KPI quick summary */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: 12,
          padding: '12px 16px',
          backgroundColor: 'var(--color-muted, #f8fafc)',
          borderRadius: 8,
          marginBottom: 20,
        }}
      >
        <div>
          <div style={{ fontSize: 11, color: 'var(--color-muted-foreground)', fontWeight: 500 }}>
            AVERAGE LOAD
          </div>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-foreground)' }}>
            {stats.avg.toLocaleString()} {unit}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: 'var(--color-muted-foreground)', fontWeight: 500 }}>
            PEAK THROUGHPUT
          </div>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-primary, #3b82f6)' }}>
            {stats.peak.toLocaleString()} {unit}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: 'var(--color-muted-foreground)', fontWeight: 500 }}>
            HEALTH STATUS
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-success, #22c55e)' }}>
            99.98% Normal
          </div>
        </div>
      </div>

      {/* Chart Canvas */}
      <div style={{ width: '100%', height: 290 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
          >
            <defs>
              <linearGradient id="rand-primaryGrad" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-primary, #3b82f6)"
                  stopOpacity={0.35}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-primary, #3b82f6)"
                  stopOpacity={0.0}
                />
              </linearGradient>
              <linearGradient id="rand-secondaryGrad" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-success, #10b981)"
                  stopOpacity={0.25}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-success, #10b981)"
                  stopOpacity={0.0}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--color-border, #e4e4e7)"
              vertical={false}
            />
            <XAxis
              dataKey="time"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: 'var(--color-muted-foreground, #71717a)' }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: 'var(--color-muted-foreground, #71717a)' }}
              tickFormatter={(v: number) => `${(v / 1000).toFixed(1)}k`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--color-popover, #ffffff)',
                borderColor: 'var(--color-border, #e4e4e7)',
                borderRadius: 8,
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                color: 'var(--color-foreground, #09090b)',
                fontSize: 12,
              }}
            />
            <Legend
              wrapperStyle={{
                fontSize: 12,
                paddingTop: 10,
                color: 'var(--color-muted-foreground, #71717a)',
              }}
            />
            <Area
              type="monotone"
              dataKey="primary"
              name={primaryLabel}
              stroke="var(--color-primary, #3b82f6)"
              strokeWidth={2.5}
              fill="url(#rand-primaryGrad)"
              activeDot={{ r: 5, strokeWidth: 0, fill: 'var(--color-primary, #3b82f6)' }}
            />
            <Area
              type="monotone"
              dataKey="secondary"
              name={secondaryLabel}
              stroke="var(--color-success, #10b981)"
              strokeWidth={2}
              fill="url(#rand-secondaryGrad)"
              activeDot={{ r: 4, strokeWidth: 0, fill: 'var(--color-success, #10b981)' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
