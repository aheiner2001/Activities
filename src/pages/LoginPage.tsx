import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { ErrorBanner } from '../components/ErrorBanner'

export function LoginPage() {
  const { user, loading, error, clearError, signInEmail, signUpEmail, signInGoogle } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!loading && user) return <Navigate to="/" replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (mode === 'signin') {
        await signInEmail(email, password)
      } else {
        await signUpEmail(email, password, displayName.trim() || 'User')
      }
      navigate('/')
    } catch {
      // error already set in auth context
    } finally {
      setSubmitting(false)
    }
  }

  async function onGoogle() {
    setSubmitting(true)
    try {
      await signInGoogle()
      navigate('/')
    } catch {
      // error already set
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main style={{ maxWidth: 420, margin: '0 auto', padding: '2rem' }}>
      <h1 style={{ marginTop: 0 }}>Activity Groups</h1>
      <p style={{ color: 'var(--muted)' }}>
        {mode === 'signin' ? 'Sign in to continue' : 'Create an account'}
      </p>
      {error ? <ErrorBanner message={error} onClose={clearError} /> : null}
      <form onSubmit={onSubmit} style={{ display: 'grid', gap: '0.75rem' }}>
        {mode === 'signup' ? (
          <label style={{ display: 'grid', gap: '0.25rem' }}>
            Display name
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              autoComplete="nickname"
            />
          </label>
        ) : null}
        <label style={{ display: 'grid', gap: '0.25rem' }}>
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </label>
        <label style={{ display: 'grid', gap: '0.25rem' }}>
          Password
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
          />
        </label>
        <button type="submit" disabled={submitting}>
          {mode === 'signin' ? 'Sign in' : 'Sign up'}
        </button>
      </form>
      <div style={{ marginTop: '1rem', display: 'grid', gap: '0.75rem' }}>
        <button type="button" className="secondary" onClick={onGoogle} disabled={submitting}>
          Continue with Google
        </button>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            clearError()
            setMode(mode === 'signin' ? 'signup' : 'signin')
          }}
        >
          {mode === 'signin' ? 'Need an account? Sign up' : 'Have an account? Sign in'}
        </button>
      </div>
    </main>
  )
}
