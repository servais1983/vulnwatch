import { useState, useEffect, useCallback, useRef } from 'react'
import './index.css'
import Sidebar from './components/Sidebar'
import SourcePanel from './components/SourcePanel'
import StatsBar from './components/StatsBar'
import SeverityChart from './components/SeverityChart'
import VendorChart from './components/VendorChart'
import VulnTable from './components/VulnTable'
import VulnDetail from './components/VulnDetail'

const API = ''

const PAGE_TITLES = {
  all:   'Overview',
  nvd:   'NVD Feed',
  ccb:   'EU CERTs',
  circl: 'CIRCL CVEs',
}

export default function App() {
  const [stats, setStats] = useState(null)
  const [vulns, setVulns] = useState([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [lastUpdate, setLastUpdate] = useState(null)
  const [selected, setSelected] = useState(null)
  const [filters, setFilters] = useState({
    source: 'all', severity: 'all', search: '', sort: 'published', page: 1, limit: 25,
  })
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem('theme')
    return saved ? saved === 'dark' : false
  })
  const searchTimer = useRef(null)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  }, [dark])

  const fetchStats = useCallback(async () => {
    try {
      const [s, u] = await Promise.all([
        fetch(`${API}/api/stats`).then(r => r.json()),
        fetch(`${API}/api/lastupdate`).then(r => r.json()),
      ])
      setStats(s)
      setLastUpdate(u.lastUpdate)
    } catch (e) { console.error('Stats:', e) }
  }, [])

  const fetchVulns = useCallback(async (f) => {
    setLoading(true)
    try {
      const params = new URLSearchParams(f)
      const res = await fetch(`${API}/api/vulnerabilities?${params}`)
      const data = await res.json()
      setVulns(data.data || [])
      setTotal(data.total || 0)
      setPages(data.pages || 1)
    } catch (e) { console.error('Vulns:', e) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { fetchStats(); fetchVulns(filters) }, [])

  const handleSearch = (val) => {
    clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => {
      const nf = { ...filters, search: val, page: 1 }
      setFilters(nf); fetchVulns(nf)
    }, 350)
  }

  const handleFilter = (key, val) => {
    const nf = { ...filters, [key]: val, page: 1 }
    setFilters(nf); fetchVulns(nf)
  }

  const handlePage = (p) => {
    const nf = { ...filters, page: p }
    setFilters(nf); fetchVulns(nf)
  }

  const handleNav = (source) => {
    const nf = { ...filters, source, page: 1 }
    setFilters(nf); fetchVulns(nf)
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      await fetch(`${API}/api/refresh`, { method: 'POST' })
      const curUpdate = lastUpdate
      const poll = setInterval(async () => {
        const u = await fetch(`${API}/api/lastupdate`).then(r => r.json())
        if (u.lastUpdate !== curUpdate) {
          clearInterval(poll)
          await fetchStats()
          await fetchVulns(filters)
          setRefreshing(false)
        }
      }, 3000)
      setTimeout(() => { clearInterval(poll); setRefreshing(false) }, 120000)
    } catch { setRefreshing(false) }
  }

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {/* Left sidebar */}
      <Sidebar
        active={filters.source}
        onNav={handleNav}
        stats={stats}
        lastUpdate={lastUpdate}
        onRefresh={handleRefresh}
        refreshing={refreshing}
      />

      {/* Main content — scrolls itself */}
      <main style={{ flex: 1, minWidth: 0, overflowY: 'auto' }}>
        {/* Top bar — sticky inside main */}
        <div style={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          padding: '16px 24px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'var(--bg-panel)',
        }}>
          <div>
            <h1 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)' }}>
              {PAGE_TITLES[filters.source] || 'Overview'}
            </h1>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
              {total.toLocaleString()} vulnerabilities · {filters.source === 'all' ? 'All sources' : PAGE_TITLES[filters.source]}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {lastUpdate && (
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-muted)' }}>
                Updated {new Date(lastUpdate).toLocaleString()}
              </span>
            )}
          <button
            onClick={() => setDark(d => !d)}
            title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              padding: '7px 10px',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              cursor: 'pointer',
              transition: 'all 0.15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)' }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)' }}
          >
            {dark ? (
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <circle cx="7" cy="7" r="3" fill="currentColor"/>
                <line x1="7" y1="1" x2="7" y2="2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                <line x1="7" y1="11.5" x2="7" y2="13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                <line x1="1" y1="7" x2="2.5" y2="7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                <line x1="11.5" y1="7" x2="13" y2="7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                <line x1="2.93" y1="2.93" x2="4" y2="4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                <line x1="10" y1="10" x2="11.07" y2="11.07" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                <line x1="11.07" y1="2.93" x2="10" y2="4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                <line x1="4" y1="10" x2="2.93" y2="11.07" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M11.5 8.5A5 5 0 1 1 5.5 2.5a3.5 3.5 0 0 0 6 6z" fill="currentColor"/>
              </svg>
            )}
            {dark ? 'Light' : 'Dark'}
          </button>
          </div>
        </div>

        {/* Content — natural flow, no height tricks */}
        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <StatsBar stats={stats} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <SeverityChart stats={stats} />
            <VendorChart stats={stats} />
          </div>
          <VulnTable
            vulns={vulns} total={total} pages={pages} loading={loading}
            filters={filters} onFilter={handleFilter} onSearch={handleSearch}
            onPage={handlePage} onSelect={setSelected}
          />
        </div>
      </main>

      {/* Right panel */}
      <SourcePanel stats={stats} />

      {/* Detail modal */}
      {selected && <VulnDetail vuln={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
