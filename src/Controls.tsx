import { useState, type FormEvent } from 'react'
import { api, type Project, type Session } from './api'
import { toLocalInput } from './format'

const PROJECT_KEY = 'deck.project'

interface Props {
  mine: Session | null
  projects: Project[]
  now: number
  /** reload the board; `saved` is true after a session was stopped */
  onChange: (saved?: boolean) => Promise<void>
}

export function Controls(props: Props) {
  return props.mine ? <Stop key={props.mine.id} {...props} mine={props.mine} /> : <Start {...props} />
}

function Start({ projects, onChange }: Props) {
  const [chosen, setChosen] = useState(() => Number(localStorage.getItem(PROJECT_KEY)))
  const [plan, setPlan] = useState('')
  const [newName, setNewName] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const project = projects.find((p) => p.id === chosen) ?? projects[0]
  const adding = newName !== null || projects.length === 0

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (err) {
      setError((err as Error).message)
    }
    await onChange()
    setBusy(false)
  }

  const start = (e: FormEvent) => {
    e.preventDefault()
    if (!project) return
    localStorage.setItem(PROJECT_KEY, String(project.id))
    void run(() => api.start(project.id, plan.trim()))
  }
  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!newName?.trim()) return
    void run(async () => {
      const added = await api.addProject(newName)
      setChosen(added.id)
      setNewName(null)
    })
  }

  return (
    <div className="controls">
      <div className="chips" role="group" aria-label="Project">
        {projects.map((p) => (
          <button key={p.id} type="button" className="chip" aria-pressed={p.id === project?.id} onClick={() => setChosen(p.id)}>
            {p.name}
          </button>
        ))}
        {!adding && (
          <button type="button" className="chip chip-add" onClick={() => setNewName('')}>
            + project
          </button>
        )}
      </div>
      {adding && (
        <form className="row" onSubmit={add}>
          <input autoFocus placeholder="new project name" aria-label="New project name" maxLength={80} value={newName ?? ''} onChange={(e) => setNewName(e.target.value)} />
          <button className="btn" disabled={busy || !newName?.trim()}>
            Add
          </button>
          {projects.length > 0 && (
            <button type="button" className="btn" onClick={() => setNewName(null)}>
              Cancel
            </button>
          )}
        </form>
      )}
      <form className="row" onSubmit={start}>
        <input placeholder="what are you about to do?" aria-label="What are you about to do?" maxLength={200} value={plan} onChange={(e) => setPlan(e.target.value)} />
        <button className="btn btn-primary" disabled={busy || !project}>
          ▶ Start
        </button>
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

function Stop({ mine, now, onChange }: Props & { mine: Session }) {
  const [summary, setSummary] = useState('')
  const [endedAt, setEndedAt] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const long = now - Date.parse(mine.started_at) > 8 * 3600_000

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.stop(summary.trim(), endedAt ? new Date(endedAt).toISOString() : null)
      await onChange(true)
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
      await onChange()
    }
  }

  return (
    <form className="controls" onSubmit={submit}>
      {long && <p className="error">Running for over 8 hours. If you forgot to stop it, set when you really stopped.</p>}
      <textarea required maxLength={2000} rows={3} placeholder="what did you do? (needed to stop)" aria-label="What did you do?" value={summary} onChange={(e) => setSummary(e.target.value)} />
      <div className="row spread">
        {endedAt === null ? (
          <button type="button" className="link" onClick={() => setEndedAt(toLocalInput(new Date(now)))}>
            I stopped earlier
          </button>
        ) : (
          <label className="earlier">
            stopped at
            <input
              type="datetime-local"
              required
              min={toLocalInput(new Date(Date.parse(mine.started_at) + 60_000))}
              max={toLocalInput(new Date(now))}
              value={endedAt}
              onChange={(e) => setEndedAt(e.target.value)}
            />
            <button type="button" className="link" onClick={() => setEndedAt(null)}>
              use now
            </button>
          </label>
        )}
        <button className="btn btn-stop" disabled={busy || !summary.trim()}>
          ■ Stop &amp; save
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}
