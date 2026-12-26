import { useEffect, useState } from 'react'
import { loadTokens } from './api'
import { Board } from './Board'
import { SignIn } from './SignIn'

export function App() {
  const [signedIn, setSignedIn] = useState(() => !!loadTokens())
  useEffect(() => {
    const sync = () => setSignedIn(!!loadTokens())
    window.addEventListener('deck:auth', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('deck:auth', sync)
      window.removeEventListener('storage', sync)
    }
  }, [])
  return signedIn ? <Board /> : <SignIn />
}
