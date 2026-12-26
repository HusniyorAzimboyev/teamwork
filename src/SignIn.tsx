import { useState, type FormEvent } from 'react'
import { api, saveTokens } from './api'
import { Companion } from './Companion'

export function SignIn() {
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      saveTokens(await api.login(name.trim(), password))
    } catch (err) {
      // fetch throws a TypeError when the server can't be reached.
      setError(err instanceof TypeError ? 'Cannot reach the server.' : (err as Error).message)
      setBusy(false)
    }
  }

  return (
    <main className="gate">
      <div className="gate-card">
        <Companion mood="watch" line="Who goes there?" />
        <h1>
          Dev<b>Deck</b>
        </h1>
        <p className="muted">Private board for the team.</p>
        <form onSubmit={submit}>
          <input required maxLength={30} placeholder="name" aria-label="Name" autoComplete="username" value={name} onChange={(e) => setName(e.target.value)} />
          <input type="password" required placeholder="password" aria-label="Password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="btn btn-primary" disabled={busy}>
            Sign in
          </button>
        </form>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </div>
    </main>
  )
}
