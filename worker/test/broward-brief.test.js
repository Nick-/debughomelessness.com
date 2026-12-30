import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import seed from '../../frontend/src/services/broward-brief.json' with { type: 'json' };
import { getAgendaCountdown, timeRemaining } from '../../frontend/src/services/broward-countdown.js';
import { readBrowardBrief, refreshBrowardBrief } from '../src/broward-brief.js';

test('agenda deadline uses Eastern meeting time, stops on publication, and rolls over', () => {
  const now = Date.parse('2026-12-30T13:00:00Z');
  const first = getAgendaCountdown(seed, {}, now);
  assert.equal(first.deadline, '2027-01-03T23:00:00.000Z');
  assert.equal(first.pending, true);
  const links = { 'fortlauderdale/2027-01-05': 'https://legistar.granicus.com/FortLauderdale/meetings/test.pdf' };
  assert.equal(getAgendaCountdown(seed, links, now).agendaUrl, Object.values(links)[0]);
  assert.equal(getAgendaCountdown(seed, links, now).pending, false);
  assert.equal(getAgendaCountdown(seed, {}, Date.parse(first.deadline)).pending, false);
  assert.deepEqual(timeRemaining(first.deadline, Date.parse(first.deadline) + 1).map(([, value]) => value), [0, 0, 0, 0]);
  assert.equal(getAgendaCountdown(seed, {}, Date.parse(first.meeting.at)).deadline, '2027-01-17T23:00:00.000Z');
  assert.equal(getAgendaCountdown(seed, {}, Date.parse('2028-01-01')), null);
});

test('refresh sources both governments, passes published actions to AI, and caches an unchanged brief', async t => {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../../database/d1/migrations/0004_broward_brief.sql', import.meta.url), 'utf8'));
  t.after(() => db.close());
  const DB = { prepare(sql) {
    const statement = db.prepare(sql);
    return { first: () => statement.get(), bind: (...args) => ({ run: () => statement.run(...args) }) };
  } };
  const countyAgenda = 'https://broward.legistar1.com/broward/meetings/2027/01/agenda.pdf';
  const cityAgenda = 'https://legistar.granicus.com/FortLauderdale/meetings/2027/01/agenda.pdf';
  const cityActions = 'https://legistar.granicus.com/FortLauderdale/meetings/2027/01/Action_Summary.pdf';
  const requests = [];
  t.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    requests.push(url);
    const county = url.pathname.includes('/broward/');
    if (url.pathname.endsWith('/events')) return Response.json([county
      ? { EventId: 1, EventDate: '2027-01-26T00:00:00', EventAgendaFile: countyAgenda, EventMinutesStatusName: 'Draft' }
      : { EventId: 2, EventDate: '2027-01-05T00:00:00', EventAgendaFile: cityAgenda, EventMinutesStatusName: 'Final', EventMinutesFile: cityActions }]);
    return Response.json([county
      ? { EventItemMatterFile: '27-001', EventItemTitle: 'Proposal to expand the homeless outreach team', EventItemMinutesNote: 'ACTION: Approved.' }
      : { EventItemMatterFile: '27-001', EventItemTitle: 'Motion to expand emergency shelter access', EventItemActionName: 'ADOPTED' }]);
  });
  const ai = t.mock.fn(async (_, request) => {
    const inputs = JSON.parse(request.messages[1].content);
    assert.equal(inputs.find(item => item.id === 'broward/27-001').action, '');
    assert.equal(inputs.find(item => item.id === 'fortlauderdale/27-001').action, 'ADOPTED');
    return { response: { summary: 'County and city updates', items: [
      { id: 'broward/27-001', title: 'Outreach proposal', detail: 'An upcoming agenda includes an outreach proposal.' },
      { id: 'fortlauderdale/27-001', title: 'Shelter action', detail: 'The city adopted the motion.' },
    ] } };
  });
  const env = { DB, AI: { run: ai } };
  await refreshBrowardBrief(env, Date.parse('2027-01-06T08:17:00Z'));
  const brief = await readBrowardBrief(DB);
  assert.equal(brief.updates[0].type, 'Upcoming agenda');
  assert.equal(brief.updates[1].sourceUrl, cityActions);
  assert.equal(brief.updates[1].type, 'Action summary');
  assert.equal(brief.agendaLinks['broward/2027-01-26'], countyAgenda);
  assert.equal(requests.find(url => url.pathname.includes('/broward/events/1/')).searchParams.get('MinutesNote'), '0');
  await refreshBrowardBrief(env, Date.parse('2027-01-07T08:17:00Z'));
  assert.equal(ai.mock.callCount(), 1);
  assert.equal((await readBrowardBrief(DB)).checkedAt, '2027-01-07T08:17:00.000Z');
});
