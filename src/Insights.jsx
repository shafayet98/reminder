import React, { useState } from 'react'
import { ArrowLeft, BookOpen, Flame, Globe, Layers, Lock, PenLine, Search } from 'lucide-react'
import { categories } from './categories'
import './insights.css'

const colors = {
  Guidance: '#486656',
  Forgiveness: '#c18a62',
  Ease: '#8fa589',
  Protection: '#788fa6',
  Gratitude: '#d7b568',
  Other: '#aa8997',
}
const count = (n) => n.toLocaleString()
const plural = (n, noun) => count(n) + ' ' + noun + (n === 1 ? '' : 's')
const date = (day, options) =>
  new Date(day * 86400000).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options })

function Summary({ insights, user, duas, total, unique }) {
  const created = duas.filter((d) => d.mine)
  const published = created.filter((d) => d.public).length
  return (
    <div className="insight-summary">
      <section className="insight-streak">
        <h2>
          <Flame /> Current streak
        </h2>
        <strong>
          {count(user.streak)} <span>{user.streak === 1 ? 'day' : 'days'}</span>
        </strong>
        <small>Longest · {plural(insights.longest, 'day')}</small>
        <svg className="streak-sprig" viewBox="0 0 110 140" fill="none" aria-hidden="true">
          <path d="M96 145Q43 94 65 22" />
          {[
            [59, 47, 13],
            [58, 66, -51],
            [60, 85, 52],
            [66, 104, -65],
            [76, 120, 40],
            [90, 136, -72],
          ].map(([x, y, a]) => (
            <g key={y} transform={`translate(${x} ${y}) rotate(${a})`}>
              <path fill="currentColor" fillOpacity=".13" d="M0 0Q-21-23 0-49Q17-24 0 0Z" />
              <path d="M0 0Q-4-18 0-45M-1-10l-7-12m6 4 8-11m-8 3-5-9m5 2 5-7" />
            </g>
          ))}
        </svg>
      </section>
      <section>
        <h2>
          <BookOpen /> Total reads
        </h2>
        <strong>{count(total)}</strong>
        <small>{plural(unique, 'unique dua')}</small>
      </section>
      <section>
        <h2>
          <Layers /> Stacks completed
        </h2>
        <strong>{count(insights.finishes)}</strong>
        <small>{plural(insights.completedDays, 'day')} completed</small>
      </section>
      <section>
        <h2>
          <PenLine /> Duas created
        </h2>
        <strong>{count(created.length)}</strong>
        <small>
          <span>
            <Lock /> {count(created.length - published)} private
          </span>
          <span>
            <Globe /> {count(published)} public
          </span>
        </small>
      </section>
    </div>
  )
}

function Activity({ today, recent, go, hasStack }) {
  const [period, setPeriod] = useState(7)
  const history = new Map(recent.map((row) => [row.read_day, row.reads]))
  const days = Array.from({ length: period }, (_, index) => today - period + index + 1)
  const values = days.map((day) => history.get(day) || 0)
  const step = Math.ceil(Math.max(1, ...values) / 4)
  const total = values.reduce((sum, n) => sum + n, 0)
  return (
    <section className="insight-panel">
      <div className="insight-heading">
        <h2>Reading activity</h2>
        <div className="activity-range" role="group" aria-label="Reading activity period">
          {[7, 30].map((n) => (
            <button key={n} aria-pressed={n === period} onClick={() => setPeriod(n)}>
              {n} days
            </button>
          ))}
        </div>
      </div>
      <p aria-live="polite">
        {plural(total, 'read')} · {plural(values.filter(Boolean).length, 'active day')}
      </p>
      {total ? (
        <div
          className="activity-plot"
          role="group"
          aria-label="Daily reads. Use the left and right arrow keys to explore days."
          data-period={period}
        >
          {[4, 3, 2, 1, 0].map((n) => (
            <div key={n} className="activity-tick" style={{ bottom: n * 25 + '%' }} aria-hidden="true">
              <span>{count(n * step)}</span>
            </div>
          ))}
          {days.map((day, i) => {
            const reads = values[i]
            const dayLabel = date(day, { day: 'numeric', month: 'short' })
            const label = day === today ? 'Today' : date(day, { weekday: 'short' })
            return (
              <div
                className="activity-day"
                key={day}
                tabIndex={day === today ? 0 : -1}
                onKeyDown={(event) => {
                  const target = event.currentTarget
                  if (event.key === 'ArrowLeft' && i > 0) target.previousElementSibling.focus()
                  if (event.key === 'ArrowRight') target.nextElementSibling?.focus()
                }}
                role="img"
                aria-label={dayLabel + ', ' + plural(reads, 'read')}
              >
                {reads > 0 && (
                  <div
                    className="activity-bar"
                    data-today={day === today}
                    style={{ height: (reads / (4 * step)) * 100 + '%' }}
                  >
                    {period === 7 && <b>{count(reads)}</b>}
                  </div>
                )}
                <span className="activity-tooltip" aria-hidden="true">
                  {dayLabel} · {plural(reads, 'read')}
                </span>
                <span className="activity-label" aria-hidden="true">
                  {period === 7 ? label : [0, 7, 14, 21, 29].includes(i) ? dayLabel : ''}
                </span>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="activity-empty">
          <BookOpen size={28} />
          <span>No reads in the last {period} days</span>
          <button className="btn" onClick={() => go(hasStack ? 'My stack' : 'Discover')}>
            {hasStack ? 'Read my stack' : 'Browse duas'}
          </button>
        </div>
      )}
    </section>
  )
}

function CategoryChart({ totals, total }) {
  const sorted = [...categories].sort((a, b) => totals[b] - totals[a])
  let start = 0
  const segments = sorted
    .filter((name) => totals[name])
    .map((name) => {
      const end = start + (totals[name] / total) * 100
      const segment = colors[name] + ' ' + start + '% ' + end + '%'
      start = end
      return segment
    })
  const leaders = sorted.filter((name) => totals[name] === totals[sorted[0]])
  return (
    <section className="insight-panel">
      <h2>Reads by category</h2>
      <p>
        {!total
          ? 'Your most-read category will appear here.'
          : leaders.length === 1
            ? sorted[0] + ' is your most-read category.'
            : leaders.length + ' categories tied for most reads.'}
      </p>
      <div className="category-breakdown">
        <div
          className="category-ring"
          aria-hidden="true"
          style={{ background: total ? 'conic-gradient(' + segments.join(', ') + ')' : 'var(--button)' }}
        >
          <div>
            <strong>{count(total)}</strong>
            <span>{total === 1 ? 'read' : 'reads'}</span>
          </div>
        </div>
        <ul>
          {sorted.map((name) => (
            <li key={name}>
              <span className="category-key" style={{ background: colors[name] }} />
              {name}
              <b>{count(totals[name])}</b>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function DuaCounts({ rows }) {
  const [search, setSearch] = useState('')
  const [limit, setLimit] = useState(6)
  const matches = rows.filter((row) => row.title.toLowerCase().includes(search.trim().toLowerCase()))
  const peak = rows[0]?.reads || 1
  return (
    <section className="insight-panel dua-counts">
      <div className="insight-heading">
        <h2>Reads by dua</h2>
        {rows.length > 0 && (
          <label className="insight-search">
            <Search size={16} />
            <input
              type="search"
              aria-label="Search duas"
              placeholder="Search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setLimit(6)
              }}
            />
          </label>
        )}
      </div>
      {matches.length ? (
        <ol>
          {matches.slice(0, limit).map(({ id, title, category, reads }) => (
            <li key={id}>
              <span dir="auto">{title}</span>
              <small>
                {category && <span className="category-key" style={{ background: colors[category] }} />}
                {category}
              </small>
              <div className="dua-meter">
                <div style={{ width: (reads / peak) * 100 + '%' }} />
              </div>
              <b>{plural(reads, 'read')}</b>
            </li>
          ))}
        </ol>
      ) : (
        <p>{rows.length ? 'No matching duas.' : 'Save a dua to see its read count here.'}</p>
      )}
      {matches.length > limit && (
        <button className="btn" onClick={() => setLimit(limit + 12)}>
          Show more duas
        </button>
      )}
    </section>
  )
}

export function Insights({ user, duas, today, insights, busy, go }) {
  const reads = new Map()
  const totals = Object.fromEntries(categories.map((name) => [name, 0]))
  let total = 0
  for (const row of insights?.byDua || []) {
    total += row.reads
    totals[row.category] += row.reads
    reads.set(row.dua, (reads.get(row.dua) || 0) + row.reads)
  }
  const unique = reads.size
  const rows = duas
    .filter((d) => d.saved || reads.has(d.id))
    .map((d) => {
      const value = reads.get(d.id) || 0
      reads.delete(d.id)
      return { ...d, reads: value }
    })
  if (reads.size)
    rows.push({
      id: 'unavailable',
      title: 'Unavailable duas',
      category: '',
      reads: [...reads.values()].reduce((sum, n) => sum + n, 0),
    })
  rows.sort((a, b) => b.reads - a.reads || a.title.localeCompare(b.title))
  return (
    <section className="insights">
      <button className="back-categories" onClick={() => go('Profile')}>
        <ArrowLeft size={17} /> Back to profile
      </button>
      <div className="insight-heading">
        <h1>My insights</h1>
        <small>
          <Lock size={13} /> Only visible to you
        </small>
      </div>
      {!insights && busy && <p role="status">Loading insights…</p>}
      {insights && (
        <>
          {insights.partial && (
            <p className="insight-note">
              Earlier history is incomplete. Only your last streak and the latest read of each saved dua
              were recorded before Insights.
            </p>
          )}
          <Summary {...{ user, duas, insights, total, unique }} />
          <div className="insight-charts">
            <Activity
              today={today}
              recent={insights.recent}
              go={go}
              hasStack={duas.some((d) => d.saved)}
            />
            <CategoryChart totals={totals} total={total} />
          </div>
          <DuaCounts rows={rows} />
          <p className="insight-note">
            Each dua you mark as read in My stack counts, including during “Read again”. Only the first
            full stack each day counts toward your streak.
          </p>
        </>
      )}
    </section>
  )
}
