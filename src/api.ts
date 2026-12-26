export interface Project {
  id: number
  name: string
}

export interface Session {
  id: number
  person: { id: number; name: string }
  project: Project
  plan: string
  summary: string
  started_at: string
  /** null while the stopwatch is running */
  ended_at: string | null
  seconds: number
  /** the end time was typed in, not taken from the clock */
  edited: boolean
  long: boolean
}

export interface Totals {
  id: number
  name: string
  today: number
  week: number
  all: number
}

export interface Member {
  id: number
  name: string
  is_me: boolean
  /** finished seconds on each of the last 7 days, oldest first */
  days: number[]
  last: Session | null
}

export interface Board {
  /** the server's time, so timers don't depend on this device's clock */
  now: string
  mine: Session | null
  running: Session[]
  members: Member[]
  projects: Project[]
  people: Totals[]
  project_totals: Totals[]
}

export interface Tokens {
  access: string
  refresh: string
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const KEY = 'deck.tokens'

export function loadTokens(): Tokens | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Tokens | null
  } catch {
    return null
  }
}

export function saveTokens(tokens: Tokens | null) {
  try {
    if (tokens) localStorage.setItem(KEY, JSON.stringify(tokens))
    else localStorage.removeItem(KEY)
  } catch {
    /* storage unavailable: signed in until the page is closed */
  }
  window.dispatchEvent(new Event('deck:auth'))
}

/** The first readable message in an error body: {"detail": "…"} or {"field": ["…"]}. */
function messageIn(data: unknown): string | undefined {
  if (typeof data === 'string') return data.length < 200 && !data.startsWith('<') ? data : undefined
  if (data && typeof data === 'object') {
    for (const value of Object.values(data)) {
      const found = messageIn(value)
      if (found) return found
    }
  }
  return undefined
}

let refreshing: Promise<string | null> | null = null

function refresh(): Promise<string | null> {
  const tokens = loadTokens()
  if (!tokens) return Promise.resolve(null)
  refreshing ??= fetch('/api/v1/auth/jwt/refresh/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh: tokens.refresh }),
  })
    .then(async (res) => {
      // Only a refused token signs you out; a server hiccup doesn't.
      if (res.status === 401) saveTokens(null)
      if (!res.ok) return null
      const data = (await res.json()) as Partial<Tokens>
      saveTokens({ access: data.access!, refresh: data.refresh ?? tokens.refresh })
      return data.access!
    })
    .catch(() => null)
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

async function request<T>(path: string, body?: unknown, signedIn = true): Promise<T> {
  const send = (token?: string) =>
    fetch(`/api/v1${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  let res = await send(signedIn ? loadTokens()?.access : undefined)
  if (res.status === 401 && signedIn) {
    const fresh = await refresh()
    if (fresh) res = await send(fresh)
  }
  const data: unknown = await res.json().catch(() => undefined)
  if (!res.ok) throw new ApiError(res.status, messageIn(data) ?? `Request failed (${res.status})`)
  return data as T
}

export const api = {
  login: (name: string, password: string) => request<Tokens>('/team/login/', { name, password }, false),

  board: () => request<Board>('/team/'),
  log: (person: number) => request<{ results: Session[] }>(`/team/sessions/?person=${person}`),
  feed: () => request<{ results: Session[] }>('/team/sessions/'),
  start: (project: number, plan: string) => request<Session>('/team/sessions/', { project, plan }),
  stop: (summary: string, ended_at: string | null) => request<Session>('/team/sessions/stop/', { summary, ended_at }),
  addProject: (name: string) => request<Project>('/team/projects/', { name }),
}
