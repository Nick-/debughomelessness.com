export function getAgendaCountdown(brief, agendaLinks, now) {
  const meeting = brief.meetings.find(item => Date.parse(item.at) > now)
  if (!meeting) return null

  const deadline = Date.parse(meeting.at) - brief.agendaPostingHours * 3600000
  const agendaUrl = meeting.agency ? agendaLinks[`${meeting.agency}/${meeting.at.slice(0, 10)}`] : null
  return { meeting, deadline: new Date(deadline).toISOString(), agendaUrl, pending: !agendaUrl && deadline > now }
}

export function timeRemaining(at, now) {
  const seconds = Math.max(0, Math.ceil((Date.parse(at) - now) / 1000))
  return [
    ['Days', Math.floor(seconds / 86400)],
    ['Hours', Math.floor(seconds / 3600) % 24],
    ['Minutes', Math.floor(seconds / 60) % 60],
    ['Seconds', seconds % 60],
  ]
}
