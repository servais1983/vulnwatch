import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'

const SEV_COLORS = {
  CRITICAL: '#dc2626',
  HIGH: '#ea580c',
  MEDIUM: '#d97706',
  LOW: '#16a34a',
  INFO: '#4f46e5',
  UNKNOWN: '#9ca3af',
}

const SEV_ORDER = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO', 'UNKNOWN']

export default function SeverityChart({ stats }) {
  if (!stats) return <ChartSkeleton title="Severity Distribution" />

  const data = SEV_ORDER
    .map(key => ({ name: key, value: stats.bySeverity?.[key] || 0 }))
    .filter(d => d.value > 0)

  const total = data.reduce((s, d) => s + d.value, 0)

  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-md)',
      padding: '16px 20px',
    }}>
      <div style={{
        fontFamily: 'var(--font-mono)',
        fontSize: '11px',
        color: 'var(--text-muted)',
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        marginBottom: '16px',
      }}>
        Severity Distribution
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
        {/* Donut */}
        <div style={{ width: 130, height: 130, flexShrink: 0 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={38}
                outerRadius={58}
                paddingAngle={2}
                dataKey="value"
                strokeWidth={0}
              >
                {data.map((entry) => (
                  <Cell key={entry.name} fill={SEV_COLORS[entry.name]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Legend + bars */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {data.map(d => (
            <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '1px', background: SEV_COLORS[d.name], flexShrink: 0 }} />
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-muted)', width: '60px', letterSpacing: '0.05em' }}>
                {d.name}
              </div>
              <div style={{ flex: 1, height: '3px', background: 'var(--border)', borderRadius: '2px', overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${(d.value / total) * 100}%`,
                  background: SEV_COLORS[d.name],
                  borderRadius: '2px',
                }} />
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: SEV_COLORS[d.name], width: '28px', textAlign: 'right' }}>
                {d.value}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const d = payload[0]
  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: '4px',
      padding: '8px 12px',
      fontFamily: 'var(--font-mono)',
      fontSize: '11px',
    }}>
      <div style={{ color: d.payload && SEV_COLORS[d.name], fontWeight: 600 }}>{d.name}</div>
      <div style={{ color: 'var(--text-muted)' }}>{d.value} entries</div>
    </div>
  )
}

function ChartSkeleton({ title }) {
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '16px 20px' }}>
      <div className="skeleton" style={{ height: '11px', width: '140px', marginBottom: '16px' }} />
      <div className="skeleton" style={{ height: '130px' }} />
    </div>
  )
}
