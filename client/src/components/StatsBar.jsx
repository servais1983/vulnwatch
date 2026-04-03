export default function StatsBar({ stats }) {
  if (!stats) return <StatsBarSkeleton />

  const total = stats.total || 1

  const featured = [
    {
      label: 'Critical',
      sub: 'vulnerabilities',
      value: stats.bySeverity?.CRITICAL || 0,
      color: '#dc2626',
      bg: 'rgba(220,38,38,0.07)',
      border: 'rgba(220,38,38,0.2)',
    },
    {
      label: 'High',
      sub: 'vulnerabilities',
      value: stats.bySeverity?.HIGH || 0,
      color: '#ea580c',
      bg: 'rgba(234,88,12,0.07)',
      border: 'rgba(234,88,12,0.2)',
    },
    {
      label: 'EU CERTs',
      sub: 'advisories',
      value: stats.ccbCount || 0,
      color: '#4f46e5',
      bg: 'rgba(79,70,229,0.07)',
      border: 'rgba(79,70,229,0.2)',
    },
    {
      label: 'NVD + CIRCL',
      sub: 'CVE entries',
      value: (stats.nvdCount || 0) + (stats.circlCount || 0),
      color: '#2563eb',
      bg: 'rgba(37,99,235,0.07)',
      border: 'rgba(37,99,235,0.2)',
    },
  ]

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
      {featured.map((c, i) => (
        <FeaturedCard key={i} {...c} />
      ))}
    </div>
  )
}

function FeaturedCard({ label, sub, value, color, bg, border }) {
  return (
    <div
      className="fade-up"
      style={{
        background: bg,
        border: `1px solid ${border}`,
        borderRadius: 'var(--radius-lg)',
        padding: '20px 24px',
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
      }}
    >
      <div style={{
        width: '48px', height: '48px', borderRadius: '12px',
        background: color,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
      }}>
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
          <circle cx="11" cy="11" r="8" stroke="rgba(255,255,255,0.9)" strokeWidth="2"/>
          <path d="M11 7v4l3 3" stroke="rgba(255,255,255,0.9)" strokeWidth="2" strokeLinecap="round"/>
        </svg>
      </div>
      <div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '28px', fontWeight: 700, color: color, lineHeight: 1 }}>
          {value}
        </div>
        <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', marginTop: '4px' }}>
          {label}
        </div>
        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '1px' }}>
          {sub}
        </div>
      </div>
    </div>
  )
}

function StatsBarSkeleton() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
      {Array(4).fill(0).map((_, i) => (
        <div key={i} className="skeleton" style={{ height: '150px', borderRadius: 'var(--radius-lg)' }} />
      ))}
    </div>
  )
}
