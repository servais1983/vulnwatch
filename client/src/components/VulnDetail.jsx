import { format, parseISO } from 'date-fns'
import { useEffect } from 'react'

export default function VulnDetail({ vuln, onClose }) {
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  const sourceColor = vuln.source === 'NIST NVD' ? '#2563eb'
    : vuln.source === 'CIRCL' ? '#d97706'
    : '#16a34a'

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.6)',
          zIndex: 200,
          backdropFilter: 'blur(2px)',
        }}
      />

      {/* Panel */}
      <div style={{
        position: 'fixed',
        top: 0, right: 0, bottom: 0,
        width: 'min(560px, 100vw)',
        background: 'var(--bg-panel)',
        borderLeft: '1px solid var(--border-light)',
        zIndex: 201,
        overflowY: 'auto',
        animation: 'slide-in 0.2s ease',
      }}>
        <style>{`
          @keyframes slide-in {
            from { transform: translateX(32px); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
          }
        `}</style>

        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
          padding: '20px 24px 16px',
          borderBottom: '1px solid var(--border)',
          position: 'sticky', top: 0,
          background: 'var(--bg-panel)',
          zIndex: 1,
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '15px',
                fontWeight: 600,
                color: 'var(--accent)',
              }}>
                {vuln.id}
              </span>
              <span className={`badge badge-${vuln.severity}`}>{vuln.severity}</span>
              {vuln.score != null && (
                <span style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '13px',
                  fontWeight: 700,
                  color: scoreColor(vuln.score),
                  padding: '1px 7px',
                  border: `1px solid ${scoreColor(vuln.score)}40`,
                  borderRadius: '2px',
                }}>
                  {vuln.score.toFixed(1)}
                </span>
              )}
            </div>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '4px',
              padding: '2px 7px',
              border: `1px solid ${sourceColor}30`,
              borderRadius: 'var(--radius)',
              background: `${sourceColor}10`,
            }}>
              <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: sourceColor }} />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: sourceColor }}>
                {vuln.source}
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              color: 'var(--text-muted)',
              padding: '4px',
              borderRadius: 'var(--radius)',
              fontSize: '18px',
              lineHeight: 1,
              transition: 'color 0.15s',
            }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--text-primary)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* Title if CCB */}
          {vuln.title && (
            <div>
              <SectionLabel>Advisory Title</SectionLabel>
              <div style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.6, fontWeight: 500 }}>
                {vuln.title}
              </div>
            </div>
          )}

          {/* Description */}
          <div>
            <SectionLabel>Description</SectionLabel>
            <div style={{
              fontSize: '12px',
              color: 'var(--text-secondary)',
              lineHeight: 1.7,
              padding: '12px 14px',
              background: 'var(--bg-input)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
            }}>
              {vuln.description || 'No description available.'}
            </div>
          </div>

          {/* Metadata grid */}
          <div>
            <SectionLabel>Details</SectionLabel>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <MetaItem label="Published" value={vuln.published ? format(parseISO(vuln.published), 'dd MMM yyyy HH:mm') : '—'} mono />
              <MetaItem label="Modified" value={vuln.modified ? format(parseISO(vuln.modified), 'dd MMM yyyy HH:mm') : '—'} mono />
              {vuln.cwe && <MetaItem label="CWE" value={vuln.cwe} mono />}
              {vuln.score != null && <MetaItem label="CVSS Score" value={vuln.score.toFixed(1)} mono color={scoreColor(vuln.score)} />}
            </div>
          </div>

          {/* Affected vendors */}
          {(vuln.affected || []).length > 0 && (
            <div>
              <SectionLabel>Affected Products</SectionLabel>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                {vuln.affected.map((a, i) => (
                  <span key={i} style={{
                    padding: '3px 9px',
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border-light)',
                    borderRadius: '2px',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11px',
                    color: 'var(--text-secondary)',
                  }}>
                    {a}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* References */}
          {(vuln.references || []).length > 0 && (
            <div>
              <SectionLabel>References</SectionLabel>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                {vuln.references.map((r, i) => (
                  <a
                    key={i}
                    href={r}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11px',
                      color: 'var(--accent)',
                      textDecoration: 'none',
                      padding: '6px 10px',
                      background: 'var(--accent-dim)',
                      border: '1px solid rgba(37,99,235,0.2)',
                      borderRadius: 'var(--radius)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(37,99,235,0.12)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'var(--accent-dim)'}
                  >
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" style={{ flexShrink: 0 }}>
                      <path d="M1 5H9M5 1L9 5L5 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    {r}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* NVD link */}
          {vuln.url && (
            <a
              href={vuln.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                textDecoration: 'none',
                alignSelf: 'flex-start',
              }}
            >
              <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
                <path d="M1 10L10 1M10 1H4M10 1V7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              View Full Advisory
            </a>
          )}
        </div>
      </div>
    </>
  )
}

function SectionLabel({ children }) {
  return (
    <div style={{
      fontFamily: 'var(--font-mono)',
      fontSize: '10px',
      color: 'var(--text-muted)',
      letterSpacing: '0.08em',
      textTransform: 'uppercase',
      marginBottom: '8px',
    }}>
      {children}
    </div>
  )
}

function MetaItem({ label, value, mono, color }) {
  return (
    <div style={{
      padding: '9px 12px',
      background: 'var(--bg-input)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius)',
    }}>
      <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '3px', letterSpacing: '0.04em' }}>
        {label}
      </div>
      <div style={{
        fontFamily: mono ? 'var(--font-mono)' : 'var(--font-sans)',
        fontSize: '12px',
        color: color || 'var(--text-primary)',
        fontWeight: 500,
      }}>
        {value}
      </div>
    </div>
  )
}

function scoreColor(score) {
  if (!score) return 'var(--text-muted)'
  if (score >= 9) return '#dc2626'
  if (score >= 7) return '#ea580c'
  if (score >= 4) return '#d97706'
  return '#16a34a'
}
