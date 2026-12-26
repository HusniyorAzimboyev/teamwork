import { useCallback, useEffect, useState } from 'react'
import { api, ApiError, saveTokens, type Board as BoardData, type Member, type Session } from './api'
import { Companion, type Mood } from './Companion'
import { Controls } from './Controls'
import { ago, clock, initials, span, when } from './format'
import { Dial } from './Stopwatch'

/** Identity colours, checked for colour-blind separation on the panel colour. */
const COLOURS = ['#3b82f6', '#d97706', '#0d9488']
/** A person keeps their colour whoever is looking: it follows their account, not their row. */
function colourOf(members: Member[], id: number) {
  const order = members.map((m) => m.id).sort((a, b) => a - b)
  return COLOURS[Math.max(0, order.indexOf(id)) % COLOURS.length]
}

function useBoard() {
  const [data, setData] = useState<BoardData | null>(null)
  const [feed, setFeed] = useState<Session[]>([])
  const [error, setError] = useState<Error | null>(null)
  /** server time minus this device's time */
  const [skew, setSkew] = useState(0)

  const load = useCallback(async () => {
    try {
      const board = await api.board()
      setSkew(Date.parse(board.now) - Date.now())
      setData(board)
      setFeed((await api.feed()).results)
      setError(null)
    } catch (err) {
      setError(err as Error)
    }
  }, [])

  useEffect(() => {
    void load()
    const id = setInterval(load, 20_000)
    window.addEventListener('focus', load)
    return () => {
      clearInterval(id)
      window.removeEventListener('focus', load)
    }
  }, [load])

  const [tick, setTick] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setTick(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  return { data, feed, error, load, now: tick + skew }
}

function Avatar({ name, live }: { name: string; live: boolean }) {
  return <span className={live ? 'avatar live' : 'avatar'}>{initials(name)}</span>
}

function Sidebar({ data, now, selected, onSelect }: { data: BoardData; now: number; selected: number; onSelect: (id: number) => void }) {
  const liveCount = data.running.length
  return (
    <aside className="sidebar">
      <div className="brand">
        <img src="/favicon.svg" alt="" width="28" height="28" />
        <span>
          Dev<b>Deck</b>
        </span>
      </div>
      <p className="eyebrow">
        Crew · <span className={liveCount ? 'online' : ''}>{liveCount} working</span>
      </p>
      <nav aria-label="Team">
        {data.members.map((member) => {
          const session = data.running.find((s) => s.person.id === member.id)
          const today = data.people.find((p) => p.id === member.id)?.today ?? 0
          return (
            <button
              key={member.id}
              className={member.is_me ? 'member me' : 'member'}
              style={{ '--who': colourOf(data.members, member.id) } as React.CSSProperties}
              aria-current={member.id === selected}
              onClick={() => onSelect(member.id)}
            >
              <Avatar name={member.name} live={!!session} />
              <span className="member-text">
                <span className="member-name">
                  {member.name}
                  {member.is_me && <small>you</small>}
                </span>
                <span className="member-doing">
                  {session ? session.plan || session.project.name : member.last ? member.last.summary : 'No sessions yet'}
                </span>
                <span className="member-meta">
                  {session ? (
                    <b>● {clock((now - Date.parse(session.started_at)) / 1000)}</b>
                  ) : (
                    <span>{member.last ? `off · ${ago(member.last.ended_at!, now)}` : 'off'}</span>
                  )}
                  <span>{span(today)} today</span>
                </span>
              </span>
            </button>
          )
        })}
      </nav>
      <button className="link signout" onClick={() => saveTokens(null)}>
        Sign out
      </button>
    </aside>
  )
}

function Week({ days, now }: { days: number[]; now: number }) {
  const top = Math.max(...days, 3600)
  const day = (back: number) => new Date(now - back * 86_400_000)
  // Days are counted in Tashkent time on the server, so name them the same way.
  const name = (date: Date, style: 'short' | 'long') => date.toLocaleDateString('en-GB', { weekday: style, timeZone: 'Asia/Tashkent' })
  return (
    <ol className="week">
      {days.map((seconds, i) => {
        const date = day(days.length - 1 - i)
        return (
          <li key={i} tabIndex={0} aria-label={`${name(date, 'long')}: ${span(seconds)}`} data-tip={`${name(date, 'short')} · ${span(seconds)}`}>
            <span className="bar-slot">
              <span className="bar" style={{ height: `${(seconds / top) * 100}%` }} />
            </span>
            <span className="day">{name(date, 'short').slice(0, 2)}</span>
          </li>
        )
      })}
    </ol>
  )
}

function Feed({ sessions, members }: { sessions: Session[]; members: Member[] }) {
  if (!sessions.length) return <p className="muted">Nothing logged yet.</p>
  return (
    <ul className="feed">
      {sessions.map((s) => (
        <li key={s.id} style={{ '--who': colourOf(members, s.person.id) } as React.CSSProperties}>
          <div className="feed-head">
            <b>{s.person.name}</b>
            <span className="tag">{s.project.name}</span>
            <span className="feed-time">
              {when(s.started_at)} · {span(s.seconds)}
              {s.edited && ' · edited'}
            </span>
          </div>
          <p>{s.summary}</p>
        </li>
      ))}
    </ul>
  )
}

function companionFor(mine: boolean, name: string, session: Session | undefined, seconds: number, cheering: boolean): { mood: Mood; line: string } {
  if (cheering && mine) return { mood: 'cheer', line: 'Saved. Nice work!' }
  if (!mine) {
    return session
      ? { mood: 'watch', line: `${name} is on it. Don't poke.` }
      : { mood: 'sleep', line: `${name} is away.` }
  }
  if (!session) return { mood: 'sleep', line: 'Zzz… wake me with Start.' }
  if (seconds > 8 * 3600) return { mood: 'tired', line: 'Still here? Did you forget me?' }
  if (seconds > 90 * 60) return { mood: 'watch', line: 'Long stretch. Water break?' }
  return { mood: 'focus', line: 'Locked in. I am watching the clock.' }
}

export function Board() {
  const { data, feed, error, load, now } = useBoard()
  const [picked, setPicked] = useState<number | null>(null)
  const [log, setLog] = useState<{ person: number; sessions: Session[] } | null>(null)
  const [cheering, setCheering] = useState(false)

  const me = data?.members.find((m) => m.is_me)
  const person = data?.members.find((m) => m.id === picked) ?? me
  const session = data?.running.find((s) => s.person.id === person?.id)
  const seconds = session ? (now - Date.parse(session.started_at)) / 1000 : 0

  // A teammate's own log: reloaded whenever the board says their last session changed.
  const other = person && !person.is_me ? person : undefined
  const otherId = other?.id
  const otherLast = other?.last?.id
  useEffect(() => {
    if (otherId === undefined) return
    api.log(otherId).then((res) => setLog({ person: otherId, sessions: res.results }), () => {})
  }, [otherId, otherLast])

  const mineSince = data?.mine?.started_at
  const mineSeconds = mineSince ? Math.floor((now - Date.parse(mineSince)) / 1000) : null
  useEffect(() => {
    document.title = mineSeconds === null ? 'DevDeck' : `${clock(mineSeconds)} · DevDeck`
  }, [mineSeconds])

  useEffect(() => {
    if (!cheering) return
    const id = setTimeout(() => setCheering(false), 6000)
    return () => clearTimeout(id)
  }, [cheering])

  if (!data || !person) {
    if (error instanceof ApiError && error.status === 403)
      return (
        <main className="gate">
          <div className="gate-card">
            <Companion mood="sleep" line="You're not on the crew yet." />
            <p className="muted">Ask the owner to add your account to the team.</p>
            <button className="btn" onClick={() => saveTokens(null)}>
              Sign out
            </button>
          </div>
        </main>
      )
    return <main className="gate muted">{error ? 'Cannot reach the server. Retrying…' : 'Loading…'}</main>
  }

  const totals = data.people.find((p) => p.id === person.id)
  const pal = companionFor(person.is_me, person.name, session, seconds, cheering)
  const reload = async (saved?: boolean) => {
    if (saved) setCheering(true)
    await load()
  }

  return (
    <div className="deck">
      <Sidebar data={data} now={now} selected={person.id} onSelect={setPicked} />
      <main className="stage" style={{ '--who': colourOf(data.members, person.id) } as React.CSSProperties}>
        {error && <p className="error">Connection lost. Showing what I last saw.</p>}
        <header className="stage-head">
          <div>
            <p className="eyebrow">{person.is_me ? 'Your stopwatch' : `${person.name}'s stopwatch`}</p>
            <h1>{session ? session.plan || session.project.name : person.is_me ? 'Ready when you are' : 'Not working right now'}</h1>
            {session && <span className="tag">{session.project.name}</span>}
          </div>
          <Companion {...pal} />
        </header>

        <section className="hero">
          <Dial seconds={seconds} running={!!session} label={session ? `since ${when(session.started_at)}` : 'idle'} />
          {person.is_me && <Controls mine={data.mine} projects={data.projects} now={now} onChange={reload} />}
        </section>

        <section className="stats">
          <div className="stat">
            <span className="eyebrow">Logged today</span>
            <strong>{span(totals?.today ?? 0)}</strong>
          </div>
          <div className="stat">
            <span className="eyebrow">This week</span>
            <strong>{span(totals?.week ?? 0)}</strong>
          </div>
          <div className="stat">
            <span className="eyebrow">All time</span>
            <strong>{span(totals?.all ?? 0)}</strong>
          </div>
          <div className="stat stat-week">
            <span className="eyebrow">Last 7 days</span>
            <Week days={person.days} now={now} />
          </div>
        </section>

        <section>
          <h2 className="eyebrow">{person.is_me ? 'Team log' : `${person.name}'s log`}</h2>
          <Feed sessions={person.is_me ? feed : log?.person === person.id ? log.sessions : []} members={data.members} />
        </section>
      </main>
    </div>
  )
}
