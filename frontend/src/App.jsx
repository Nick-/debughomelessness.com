import React, { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, useLocation, useMatch } from 'react-router-dom'
import { analytics } from './services/analytics'
import './App.css'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import DataFreshness from './components/DataFreshness'
import Dashboard from './pages/Dashboard'
import CoCDetail from './pages/CoCDetail'
import FunctionalZero from './pages/FunctionalZero'
import BrowardUpdates from './pages/BrowardUpdates'

function PageContext() {
  const { pathname, hash, key } = useLocation()
  const coc = useMatch('/coc/:cocId')
  const broward = useMatch('/broward-updates')
  const milestones = useMatch('/functional-zero')
  const page = coc?.params.cocId || (broward && 'Broward County Homelessness Policy') ||
    (milestones && 'Functional Zero Achievements')

  useEffect(() => {
    document.title = page ? page + ' | Debug Homelessness' : 'Debug Homelessness'
    analytics.pageView()
  }, [pathname, page])
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash, key])

  return null
}

function DatasetNotes() {
  const broward = useMatch('/broward-updates')
  return broward ? null : <DataFreshness />
}

function App() {
  return (
    <Router>
      <PageContext />
      <div className="App">
        <Navbar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/coc/:cocId" element={<CoCDetail />} />
            <Route path="/functional-zero" element={<FunctionalZero />} />
            <Route path="/broward-updates" element={<BrowardUpdates />} />
          </Routes>
          <DatasetNotes />
        </main>
        <Footer />
      </div>
    </Router>
  )
}

export default App
