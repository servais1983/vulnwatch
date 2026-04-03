const SOURCES = [
  { key: 'nvd',   label: 'NIST NVD',       color: '#2563eb', dot: '#2563eb' },
  { key: 'anssi', label: 'ANSSI / CERT-FR', color: '#16a34a', dot: '#16a34a' },
  { key: 'ncsc',  label: 'NCSC-NL',         color: '#16a34a', dot: '#16a34a' },
  { key: 'enisa', label: 'ENISA',           color: '#16a34a', dot: '#16a34a' },
  { key: 'cisa',  label: 'CISA',            color: '#16a34a', dot: '#16a34a' },
  { key: 'circl', label: 'CIRCL',           color: '#d97706', dot: '#d97706' },
]

export default function SourcePanel({ stats }) {
  const nvdCount   = stats?.nvdCount   || 0
  const ccbCount   = stats?.ccbCount   || 0
  const circlCount = stats?.circlCount || 0

  return (
    <aside style={{
      width: '210px',
      flexShrink: 0,
      background: 'var(--bg-sidebar)',
      borderLeft: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      overflowY: 'auto',
    }}>
      {/* Search placeholder */}
      <div style={{ padding: '16px 14px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ position: 'relative' }}>
          <svg
            width="13" height="13" viewBox="0 0 13 13" fill="none"
            style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
          >
            <circle cx="5.5" cy="5.5" r="4" stroke="var(--text-muted)" strokeWidth="1.5"/>
            <path d="M9 9L12 12" stroke="var(--text-muted)" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          <input
            type="text"
            placeholder="Search..."
            style={{ width: '100%', paddingLeft: '32px', fontSize: '12px', borderRadius: '20px' }}
            readOnly
          />
        </div>
      </div>

      {/* Active sources */}
      <div style={{ padding: '16px 14px' }}>
        <div style={{
          fontSize: '10px',
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-muted)',
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          marginBottom: '12px',
        }}>
          Active Sources
        </div>

        <SourceRow label="NIST NVD"       dot="#2563eb" count={nvdCount}   online />
        <SourceRow label="ANSSI / CERT-FR" dot="#16a34a" count={null}      online />
        <SourceRow label="NCSC-NL"        dot="#16a34a" count={null}       online />
        <SourceRow label="ENISA"          dot="#16a34a" count={null}       online />
        <SourceRow label="CISA"           dot="#16a34a" count={null}       online />

        <div style={{
          fontSize: '10px',
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-muted)',
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          margin: '16px 0 12px',
        }}>
          CVE Enrichment
        </div>

        <SourceRow label="CIRCL LU" dot="#d97706" count={circlCount} online />

        {/* Total */}
        <div style={{
          marginTop: '20px',
          padding: '12px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)',
        }}>
          <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '4px' }}>Total advisories</div>
          <div style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '22px',
            fontWeight: 600,
            color: 'var(--text-primary)',
          }}>
            {(stats?.total || 0).toLocaleString()}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
            {nvdCount} NVD · {ccbCount} EU · {circlCount} CIRCL
          </div>
        </div>

        {/* Severity mini summary */}
        {stats?.bySeverity && (
          <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <SevRow label="Critical" count={stats.bySeverity.CRITICAL || 0} color="var(--critical)" total={stats.total} />
            <SevRow label="High"     count={stats.bySeverity.HIGH || 0}     color="var(--high)"     total={stats.total} />
            <SevRow label="Medium"   count={stats.bySeverity.MEDIUM || 0}   color="var(--medium)"   total={stats.total} />
            <SevRow label="Low"      count={stats.bySeverity.LOW || 0}       color="var(--low)"     total={stats.total} />
          </div>
        )}
      </div>
    </aside>
  )
}

function SourceRow({ label, dot, count, online }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '8px',
      padding: '7px 0',
      borderBottom: '1px solid var(--border)',
    }}>
      <div style={{
        width: '32px', height: '32px', borderRadius: '50%',
        background: 'var(--bg-card)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
        border: '1px solid var(--border)',
      }}>
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="7" r="5" stroke={dot} strokeWidth="1.5"/>
          <circle cx="7" cy="7" r="2" fill={dot}/>
        </svg>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '11px', color: 'var(--text-primary)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {label}
        </div>
        {count != null && (
          <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
            {count.toLocaleString()} entries
          </div>
        )}
      </div>
      <div style={{
        width: '8px', height: '8px', borderRadius: '50%',
        background: online ? '#16a34a' : 'var(--text-muted)',
        flexShrink: 0,
        animation: online ? 'pulse-dot 3s ease-in-out infinite' : 'none',
      }} />
    </div>
  )
}

function SevRow({ label, count, color, total }) {
  const pct = total > 0 ? (count / total) * 100 : 0
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
        <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{label}</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color }}>{count}</span>
      </div>
      <div style={{ height: '3px', background: 'var(--border)', borderRadius: '2px', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: '2px', transition: 'width 0.6s ease' }} />
      </div>
    </div>
  )
}
