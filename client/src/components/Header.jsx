import { format } from 'date-fns'

export default function Header({ lastUpdate, onRefresh, refreshing }) {
  const fmt = lastUpdate
    ? format(new Date(lastUpdate), 'dd MMM yyyy — HH:mm')
    : '—'

  return (
    <header style={{
      background: 'var(--bg-panel)',
      borderBottom: '1px solid var(--border)',
      padding: '0 24px',
      height: '52px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      position: 'sticky',
      top: 0,
      zIndex: 100,
    }}>
      {/* Left: logo + title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <rect x="2" y="2" width="7" height="7" stroke="var(--accent)" strokeWidth="1.5"/>
            <rect x="11" y="2" width="7" height="7" stroke="var(--accent)" strokeWidth="1.5" opacity="0.4"/>
            <rect x="2" y="11" width="7" height="7" stroke="var(--accent)" strokeWidth="1.5" opacity="0.4"/>
            <rect x="11" y="11" width="7" height="7" stroke="var(--accent)" strokeWidth="1.5" opacity="0.7"/>
          </svg>
          <span style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '13px',
            fontWeight: 600,
            color: 'var(--text-primary)',
            letterSpacing: '0.04em',
          }}>
            VULN<span style={{ color: 'var(--accent)' }}>WATCH</span>
          </span>
        </div>

        <div style={{ width: '1px', height: '20px', background: 'var(--border)' }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <SourceBadge label="NIST NVD" color="#2563eb" />
          <SourceBadge label="ANSSI · NCSC-NL · ENISA · CISA" color="#16a34a" />
        </div>
      </div>

      {/* Right: status + refresh */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        {lastUpdate && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div style={{
              width: '6px', height: '6px', borderRadius: '50%',
              background: '#16a34a',
              animation: 'pulse-dot 2.5s ease-in-out infinite',
            }} />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-muted)' }}>
              Updated {fmt}
            </span>
          </div>
        )}

        <button
          className="btn-primary"
          onClick={onRefresh}
          disabled={refreshing}
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <svg
            width="12" height="12" viewBox="0 0 12 12" fill="none"
            style={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }}
          >
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            <path d="M10.5 6A4.5 4.5 0 1 1 6 1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            <path d="M10.5 1.5V4.5H7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          {refreshing ? 'Fetching...' : 'Refresh'}
        </button>
      </div>
    </header>
  )
}

function SourceBadge({ label, color }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '5px',
      padding: '3px 8px',
      border: `1px solid ${color}30`,
      borderRadius: '2px',
      background: `${color}08`,
    }}>
      <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: color }} />
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color, letterSpacing: '0.06em' }}>
        {label}
      </span>
    </div>
  )
}
