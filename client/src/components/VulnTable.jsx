import { format, parseISO } from 'date-fns'

const SEV_ORDER = { CRITICAL: 5, HIGH: 4, MEDIUM: 3, LOW: 2, INFO: 1, UNKNOWN: 0 }

export default function VulnTable({ vulns, total, pages, loading, filters, onFilter, onSearch, onPage, onSelect }) {
  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-md)',
      overflow: 'hidden',
    }}>
      {/* Toolbar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '12px 16px',
        borderBottom: '1px solid var(--border)',
        flexWrap: 'wrap',
      }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: '1', minWidth: '200px', maxWidth: '340px' }}>
          <svg style={{ position: 'absolute', left: '9px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
            width="13" height="13" viewBox="0 0 13 13" fill="none">
            <circle cx="5.5" cy="5.5" r="4" stroke="#4a5a6e" strokeWidth="1.5"/>
            <path d="M9 9L12 12" stroke="#4a5a6e" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          <input
            type="text"
            placeholder="CVE-ID, keyword, vendor..."
            defaultValue={filters.search}
            onChange={e => onSearch(e.target.value)}
            style={{ width: '100%', paddingLeft: '30px', fontSize: '12px' }}
          />
        </div>

        {/* Source filter */}
        <div style={{ display: 'flex', gap: '4px' }}>
          {[
            { id: 'all',   label: 'All' },
            { id: 'nvd',   label: 'NVD' },
            { id: 'ccb',   label: 'EU CERTs' },
            { id: 'circl', label: 'CIRCL' },
          ].map(s => (
            <button
              key={s.id}
              className={`btn-ghost ${filters.source === s.id ? 'active' : ''}`}
              onClick={() => onFilter('source', s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Severity filter */}
        <select
          value={filters.severity}
          onChange={e => onFilter('severity', e.target.value)}
          style={{ fontSize: '12px' }}
        >
          <option value="all">All Severities</option>
          <option value="CRITICAL">Critical</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
          <option value="INFO">Info</option>
        </select>

        {/* Sort */}
        <select
          value={filters.sort}
          onChange={e => onFilter('sort', e.target.value)}
          style={{ fontSize: '12px' }}
        >
          <option value="published">Sort: Date</option>
          <option value="score">Sort: CVSS Score</option>
          <option value="severity">Sort: Severity</option>
        </select>

        <div style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-muted)' }}>
          {total.toLocaleString()} entries
        </div>
      </div>

      {/* Table */}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['ID / Source', 'Severity', 'CVSS', 'Title / Description', 'Affected', 'Published'].map(h => (
                <th key={h} style={{
                  padding: '8px 14px',
                  textAlign: 'left',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '10px',
                  color: 'var(--text-muted)',
                  fontWeight: 500,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  whiteSpace: 'nowrap',
                  background: 'var(--bg-panel)',
                }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array(8).fill(0).map((_, i) => <SkeletonRow key={i} />)
            ) : vulns.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                  No vulnerabilities match current filters
                </td>
              </tr>
            ) : (
              vulns.map((v, i) => (
                <VulnRow key={v.id + i} vuln={v} onClick={() => onSelect(v)} />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pages > 1 && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 16px',
          borderTop: '1px solid var(--border)',
        }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-muted)' }}>
            Page {filters.page} / {pages}
          </span>
          <div style={{ display: 'flex', gap: '4px' }}>
            <button
              className="btn-ghost"
              disabled={filters.page <= 1}
              onClick={() => onPage(filters.page - 1)}
              style={{ opacity: filters.page <= 1 ? 0.3 : 1 }}
            >
              ← Prev
            </button>
            {getPageNumbers(filters.page, pages).map((p, i) =>
              p === '...' ? (
                <span key={i} style={{ padding: '5px 8px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>…</span>
              ) : (
                <button
                  key={p}
                  className={`btn-ghost ${filters.page === p ? 'active' : ''}`}
                  onClick={() => onPage(p)}
                  style={{ minWidth: '32px' }}
                >
                  {p}
                </button>
              )
            )}
            <button
              className="btn-ghost"
              disabled={filters.page >= pages}
              onClick={() => onPage(filters.page + 1)}
              style={{ opacity: filters.page >= pages ? 0.3 : 1 }}
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function VulnRow({ vuln, onClick }) {
  const srcColor = vuln.source === 'NIST NVD' ? '#2563eb'
    : vuln.source === 'CIRCL' ? '#d97706'
    : '#16a34a'
  const srcLabel = vuln.source === 'NIST NVD' ? 'NVD'
    : vuln.source === 'CIRCL' ? 'CIRCL'
    : vuln.source?.split('/')[0]?.trim() || 'EU'
  const desc = vuln.title || vuln.description || ''
  const short = desc.length > 90 ? desc.slice(0, 90) + '…' : desc
  const dateStr = vuln.published
    ? format(parseISO(vuln.published), 'dd MMM yyyy')
    : '—'

  return (
    <tr
      onClick={onClick}
      style={{
        borderBottom: '1px solid var(--border)',
        cursor: 'pointer',
        transition: 'background 0.1s',
      }}
      onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-card-hover)'}
      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
    >
      {/* ID */}
      <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--accent)', marginBottom: '2px' }}>
          {vuln.id}
        </div>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '4px',
          padding: '1px 6px',
          border: `1px solid ${srcColor}30`,
          borderRadius: '6px',
          background: `${srcColor}10`,
        }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: srcColor, letterSpacing: '0.06em' }}>
            {srcLabel}
          </span>
        </div>
      </td>

      {/* Severity */}
      <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
        <span className={`badge badge-${vuln.severity}`}>{vuln.severity}</span>
      </td>

      {/* CVSS */}
      <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
        {vuln.score != null ? (
          <span style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '13px',
            fontWeight: 600,
            color: scoreColor(vuln.score),
          }}>
            {vuln.score.toFixed(1)}
          </span>
        ) : (
          <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>—</span>
        )}
      </td>

      {/* Description */}
      <td style={{ padding: '10px 14px', maxWidth: '420px' }}>
        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
          {short}
        </div>
        {vuln.cwe && (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-muted)', marginTop: '3px' }}>
            {vuln.cwe}
          </div>
        )}
      </td>

      {/* Affected */}
      <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px', maxWidth: '160px' }}>
          {(vuln.affected || []).slice(0, 3).map((a, i) => (
            <span key={i} style={{
              padding: '1px 6px',
              background: 'var(--bg-input)',
              border: '1px solid var(--border)',
              borderRadius: '2px',
              fontFamily: 'var(--font-mono)',
              fontSize: '10px',
              color: 'var(--text-muted)',
            }}>
              {a}
            </span>
          ))}
          {(vuln.affected || []).length > 3 && (
            <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>+{vuln.affected.length - 3}</span>
          )}
        </div>
      </td>

      {/* Date */}
      <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-muted)' }}>
          {dateStr}
        </span>
      </td>
    </tr>
  )
}

function SkeletonRow() {
  return (
    <tr style={{ borderBottom: '1px solid var(--border)' }}>
      {[80, 60, 40, 300, 120, 70].map((w, i) => (
        <td key={i} style={{ padding: '12px 14px' }}>
          <div className="skeleton" style={{ height: '12px', width: w }} />
        </td>
      ))}
    </tr>
  )
}

function scoreColor(score) {
  if (!score) return 'var(--text-muted)'
  if (score >= 9) return '#dc2626'
  if (score >= 7) return '#ea580c'
  if (score >= 4) return '#d97706'
  return '#16a34a'
}

function getPageNumbers(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const pages = []
  if (current <= 4) {
    pages.push(1, 2, 3, 4, 5, '...', total)
  } else if (current >= total - 3) {
    pages.push(1, '...', total - 4, total - 3, total - 2, total - 1, total)
  } else {
    pages.push(1, '...', current - 1, current, current + 1, '...', total)
  }
  return pages
}
