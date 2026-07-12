import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import { auth, googleProvider } from '../lib/firebase'
import { ensureUserProfile } from '../services/users'

export type AuthContextValue = {
  user: User | null
  loading: boolean
  error: string | null
  clearError: () => void
  signInEmail: (email: string, password: string) => Promise<void>
  signUpEmail: (email: string, password: string, displayName: string) => Promise<void>
  signInGoogle: () => Promise<void>
  signOutUser: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

function mapAuthError(err: unknown): string {
  const code = typeof err === 'object' && err && 'code' in err ? String((err as { code: string }).code) : ''
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password.'
    case 'auth/email-already-in-use':
      return 'That email is already in use.'
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.'
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed.'
    default:
      return 'Something went wrong. Please try again.'
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    return onAuthStateChanged(auth, (next) => {
      setUser(next)
      setLoading(false)
    })
  }, [])

  const clearError = useCallback(() => setError(null), [])

  const signInEmail = useCallback(async (email: string, password: string) => {
    setError(null)
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password)
      await ensureUserProfile(cred.user)
    } catch (err) {
      setError(mapAuthError(err))
      throw err
    }
  }, [])

  const signUpEmail = useCallback(async (email: string, password: string, displayName: string) => {
    setError(null)
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password)
      await updateProfile(cred.user, { displayName })
      await ensureUserProfile(cred.user)
    } catch (err) {
      setError(mapAuthError(err))
      throw err
    }
  }, [])

  const signInGoogle = useCallback(async () => {
    setError(null)
    try {
      const cred = await signInWithPopup(auth, googleProvider)
      await ensureUserProfile(cred.user)
    } catch (err) {
      setError(mapAuthError(err))
      throw err
    }
  }, [])

  const signOutUser = useCallback(async () => {
    setError(null)
    await signOut(auth)
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      error,
      clearError,
      signInEmail,
      signUpEmail,
      signInGoogle,
      signOutUser,
    }),
    [user, loading, error, clearError, signInEmail, signUpEmail, signInGoogle, signOutUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
