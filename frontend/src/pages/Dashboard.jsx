import React, { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import './Dashboard.css'
import { getCocs, getLatestPitMetrics, getFunctionalZeroStatus, getFunctionalZeroAchievements } from '../services/api'
import CoCMap from '../components/CoCMap'
import { analytics } from '../services/analytics'

export default function Dashboard() {
  return (
    <>
      <header className="dashboard-hero">
        <div className="hero-copy">
          <p className="eyebrow">01 / National data</p>
          <h1>Debug the system. <span>Get people housed.</span></h1>
          <p className="hero-intro">Explore homelessness counts, shelter locations and housing outcomes in communities across the U.S.</p>
          <Link className="explore-data" to="/#coc-map">
            Explore the data
            <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
              <path d="M2 12h19m-7-7 7 7-7 7" />
            </svg>
          </Link>
        </div>
        <img className="hero-city" src="/city.webp" alt="" width="1536" height="1024" />
      </header>
      <NationalData />
    </>
  )
}

function NationalData() {
  const { hash, key } = useLocation()
  const [cocData, setCocData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [latestYear, setLatestYear] = useState(null)
  const [achievements, setAchievements] = useState(null)

  useEffect(() => {
    if (!loading && hash === '#coc-map') document.getElementById('coc-map')?.scrollIntoView()
  }, [hash, key, loading])

  useEffect(() => {
    let active = true
    getFunctionalZeroAchievements().then(data => { if (active) setAchievements(data) }).catch(() => {})
    Promise.all([getCocs(), getLatestPitMetrics(), getFunctionalZeroStatus()])
      .then(([cocs, metrics, statuses]) => {
        if (!active) return
        const pits = metrics.filter(m => m.metric_type === 'pit_count')
        const year = pits.length ? Math.max(...pits.map(m => m.year)) : null
        setLatestYear(year)
        const currentCounts = new Map(pits.filter(m => m.year === year).map(m => [m.coc_id, m]))
        const currentMetrics = new Map(metrics.filter(m => m.year === year).map(m => [`${m.coc_id}:${m.metric_type}`, m.value]))
        const currentCocs = cocs.filter(coc => currentCounts.has(coc.coc_id))
        setCocData(currentCocs.map(coc => {
          const pit = currentCounts.get(coc.coc_id)
          const status = statuses.find(s => s.coc_id === coc.coc_id)
          return { ...coc, name: coc.name || coc.coc_id, homeless: pit?.value ?? null,
            sheltered: currentMetrics.get(`${coc.coc_id}:pit_sheltered`) ?? null,
            unsheltered: currentMetrics.get(`${coc.coc_id}:pit_unsheltered`) ?? null,
            status: status?.status }
        }))
      })
      .catch(() => { if (active) {
        setError('Unable to load the dashboard. Please try again later.')
        analytics.track('data_load_error', { data_section: 'dashboard' })
      } })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  if (loading) {
    return <div id="coc-map" className="loading">Loading dashboard...</div>
  }
  if (error) return <div id="coc-map" className="loading" role="alert">{error}</div>
  if (!cocData.length) return <p id="coc-map">No verified data has been imported yet. Check back after the first data update.</p>

  return (
    <div className="dashboard">
      <section className="dashboard-stats" aria-label="National overview">
        <div className="stat-card">
          <h3>January {latestYear} PIT count</h3>
          <p className="stat-value">{cocData.reduce((sum, c) => sum + c.homeless, 0).toLocaleString()}</p>
          <p>People counted as experiencing homelessness on a single night</p>
        </div>
        <div className="stat-card">
          <h3>Reporting regions</h3>
          <p className="stat-value">{cocData.length}</p>
          <p>Continuums of Care (CoCs) reporting {latestYear} point-in-time counts</p>
        </div>
        <div className="stat-card">
          <h3>Historical Functional Zero</h3>
          <p className="stat-value">{achievements ? achievements.communities.length : 'Not available'}</p>
          <Link to="/functional-zero">Communities with documented milestones by population →</Link>
        </div>
      </section>

      <CoCMap cocs={cocData} year={latestYear} />

      <div className="dashboard-chart">
        <h2>20 CoCs with the highest PIT counts ({latestYear})</h2>
        <ResponsiveContainer width="100%" minWidth={650} height={360}>
          <BarChart data={[...cocData].sort((a, b) => b.homeless - a.homeless).slice(0, 20)} margin={{ bottom: 30 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="coc_id" angle={-45} textAnchor="end" height={65} interval={0} tick={{ fontSize: 11 }} />
            <YAxis />
            <Tooltip contentStyle={{ background: 'var(--raised)', borderColor: 'var(--edge)' }} cursor={{ fill: 'var(--tint)' }} labelFormatter={id => cocData.find(c => c.coc_id === id)?.name || id} formatter={value => value.toLocaleString()} />
            <Legend />
            <Bar dataKey="homeless" name="PIT count" fill="var(--mint)" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
