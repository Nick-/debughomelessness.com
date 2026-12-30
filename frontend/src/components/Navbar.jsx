import React, { useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import DiscordLink from './DiscordLink'
import Brand from './Brand'
import './Navbar.css'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const toggle = useRef(null)
  const { pathname, hash } = useLocation()
  const onMap = pathname === '/' && hash === '#coc-map'

  return (
    <nav className="navbar" aria-label="Main" onKeyDown={event => {
      if (open && event.key === 'Escape') {
        setOpen(false)
        toggle.current.focus()
      }
    }} onClick={event => {
      if (event.target.closest('a')) setOpen(false)
    }}>
      <div className="navbar-container">
        <Brand />
        <button type="button" ref={toggle} className="menu-toggle" aria-expanded={open}
          aria-controls="main-menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d={open ? 'M5 5L19 19M19 5L5 19' : 'M2 5H22M2 12H22M2 19H22'} />
          </svg>
        </button>
        <div id="main-menu" className={open ? 'navbar-menu is-open' : 'navbar-menu'}>
          <Link to="/" aria-current={pathname === '/' && !onMap ? 'page' : undefined}>Dashboard</Link>
          <Link to="/#coc-map" aria-current={onMap ? 'location' : undefined}>CoC Map</Link>
          <NavLink to="/functional-zero">Functional Zero</NavLink>
          <NavLink to="/broward-updates">Broward Updates</NavLink>
          <DiscordLink className="navbar-discord" />
          <a className="navbar-donate" href="https://github.com/sponsors/Nick-" target="_blank"
            rel="noopener noreferrer" aria-label="Donate via GitHub Sponsors (opens in a new tab)">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 21 3 12C-3 5 7-1 12 6c5-7 15-1 9 6Z" />
            </svg>
            Donate
          </a>
        </div>
      </div>
    </nav>
  )
}
