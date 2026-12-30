import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getBrowardBrief } from '../services/api'
import seedBrief from '../services/broward-brief.json'
import { getAgendaCountdown, timeRemaining } from '../services/broward-countdown'
import './BrowardUpdates.css'

const dateFormat = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium', timeZone: 'UTC',
})
const meetingFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York', timeZoneName: 'short',
})
const easternDate = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium', timeZone: 'America/New_York',
})

function ReleaseCountdown({ agendaLinks }) {
  const [now, setNow] = useState(Date.now)
  const target = getAgendaCountdown(seedBrief, agendaLinks, now)
  const meetingAt = target?.meeting.at

  useEffect(() => {
    if (!meetingAt) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [meetingAt])

  return (
    <section className="broward-countdown" aria-labelledby="broward-countdown-heading">
      <h2 id="broward-countdown-heading">Next agenda posting deadline</h2>
      {target ? (
        <>
          <p className="broward-release-status">
            {target.agendaUrl ? 'Agenda published' : !target.pending && 'Posting deadline reached'}
            {target.pending && <time dateTime={target.deadline}>{meetingFormat.format(new Date(target.deadline))}</time>}
          </p>
          <div className="broward-countdown-target">
            <h3>{target.meeting.title}</h3>
            <p>Meeting <time dateTime={target.meeting.at}>{meetingFormat.format(new Date(target.meeting.at))}</time></p>
          </div>
          {target.pending && <div className="broward-clock" role="timer" aria-live="off" aria-label="Time until the agenda posting deadline">
            {timeRemaining(target.deadline, now).map(([unit, value]) => (
              <div key={unit}>
                <strong>{String(value).padStart(2, '0')}</strong>
                <span>{unit}</span>
              </div>
            ))}
          </div>}
          <div className="broward-record-links">
            <a href={target.agendaUrl || target.meeting.url}>{target.agendaUrl ? 'Read the agenda' : 'Official meeting schedule'} <span aria-hidden="true">↗</span></a>
            <a href={seedBrief.agendaRuleUrl}>48-hour posting rule <span aria-hidden="true">↗</span></a>
          </div>
          <p className="broward-release-status">
            {target.meeting.agency === 'fortlauderdale'
              ? <>The city usually posts agendas <a href={seedBrief.fortLauderdaleAgendaInfoUrl}>the preceding Thursday evening</a>.</>
              : 'Agendas can appear earlier.'} Minutes are published separately.
          </p>
        </>
      ) : (
        <p className="broward-countdown-target">See the <a href={seedBrief.calendarUrl}>county calendar</a> for upcoming meetings.</p>
      )}
    </section>
  )
}

export default function BrowardUpdates() {
  const [brief, setBrief] = useState(seedBrief)

  useEffect(() => {
    const controller = new AbortController()
    const load = () => getBrowardBrief(controller.signal).then(data => {
      if (data?.summary && Array.isArray(data.updates)) setBrief(data)
    }).catch(() => {
      // Keep the existing briefing available while the API is offline.
    })
    load()
    const timer = window.setInterval(load, 15 * 60 * 1000)
    return () => {
      controller.abort()
      window.clearInterval(timer)
    }
  }, [])

  return (
    <article className="broward-brief">
      <header className="broward-hero">
        <p className="broward-location">Broward County, Florida</p>
        <h1>Homelessness policy updates</h1>
        <p>Track local legislation, agendas, votes, and meeting minutes.</p>
      </header>
      <div className="broward-brief-columns">
        <section className="broward-summary" aria-labelledby="broward-summary-heading">
          <h2 id="broward-summary-heading">AI briefing</h2>
          <p className="broward-summary-text">{brief.summary}</p>
          <p className="broward-meta">Local government sources reviewed <time dateTime={seedBrief.reviewedOn}>{dateFormat.format(new Date(seedBrief.reviewedOn))}</time>.</p>
          {brief.checkedAt && <p className="broward-meta">County and city commission feeds checked <time dateTime={brief.checkedAt}>{easternDate.format(new Date(brief.checkedAt))}</time>.</p>}
        </section>
        <ReleaseCountdown agendaLinks={brief.agendaLinks ?? {}} />
      </div>
      <section className="broward-activity" aria-labelledby="broward-activity-heading">
        <div className="broward-activity-heading">
          <h2 id="broward-activity-heading">Latest official records</h2>
          <div className="broward-record-links">
            {seedBrief.archives.map(archive => <a key={archive.url} href={archive.url}>{archive.title} <span aria-hidden="true">↗</span></a>)}
          </div>
        </div>
        <ul className="broward-records">
          {brief.updates.map(update => (
            <li key={update.id}>
              <div className="broward-record-date">
                <time dateTime={update.date}>{dateFormat.format(new Date(update.date))}</time>
                <p>{update.type}</p>
              </div>
              <div className="broward-record-content">
                <p className="broward-meta">{update.body}</p>
                <h3>{update.title}</h3>
                <p>{update.detail}</p>
                <div className="broward-record-links">
                  <a href={update.sourceUrl}>{update.sourceLabel} <span aria-hidden="true">↗</span></a>
                  {update.documentUrl && <a href={update.documentUrl}>{update.documentLabel} <span aria-hidden="true">↗</span></a>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <Link to="/coc/FL-601" className="broward-data-link">Broward County homelessness data (FL-601) <span aria-hidden="true">→</span></Link>
    </article>
  )
}
