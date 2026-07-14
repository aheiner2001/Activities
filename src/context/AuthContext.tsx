import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

export type LocalUser = { uid: string; displayName: string }

export type AuthContextValue = {
  user: LocalUser | null
  loading: boolean
  error: string | null
  clearError: () => void
  signInLocal: (displayName: string) => Promise<void>
  signOutUser: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

const LS_USER_KEY = 'ag_user'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<LocalUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_USER_KEY)
      if (raw) setUser(JSON.parse(raw) as LocalUser)
    } catch (e) {
      console.error('Failed to load local user', e)
    } finally {
      setLoading(false)
    }
  }, [])

  const clearError = useCallback(() => setError(null), [])

  const signInLocal = useCallback(async (displayName: string) => {
    setError(null)
    try {
      const uid = `local-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
      const u = { uid, displayName: displayName.trim() || 'Family' }
      localStorage.setItem(LS_USER_KEY, JSON.stringify(u))
      setUser(u)
    } catch (err) {
      console.error('Local sign-in failed', err)
      setError('Could not sign in locally')
      throw err
    }
  }, [])

  const signOutUser = useCallback(async () => {
    setError(null)
    localStorage.removeItem(LS_USER_KEY)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, loading, error, clearError, signInLocal, signOutUser }),
    [user, loading, error, clearError, signInLocal, signOutUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
