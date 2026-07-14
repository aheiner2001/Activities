import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { ErrorBanner } from '../components/ErrorBanner'

export function LoginPage() {
  const { user, loading, error, clearError, signInLocal } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'home' | 'join' | 'create'>('home')
  const [displayName, setDisplayName] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!loading && user) return <Navigate to="/" replace />

  async function onSubmit(e?: React.FormEvent) {
    e?.preventDefault()
    setSubmitting(true)
    try {
      await signInLocal(displayName || 'Family')
      navigate('/')
    } catch {
      // error handled in context
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="login-card">
      <header className="login-header">
        <h1>ACTIVITY GROUPS</h1>
        <p className="subtitle">JOIN AND CREATE</p>
      </header>

      {error ? <ErrorBanner message={error} onClose={clearError} /> : null}

      {mode === 'home' ? (
        <div className="home-actions">
          <button className="big" onClick={() => setMode('join')}>
            1. JOIN
          </button>
          <button className="big" onClick={() => setMode('create')}>
            2. CREATE
          </button>
        </div>
      ) : (
        <form className="entry-form" onSubmit={onSubmit}>
          <label>
            Family name
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </label>
          <div className="form-actions">
            <button type="submit" className="big" disabled={submitting}>
              Continue
            </button>
            <button
              type="button"
              className="secondary small"
              onClick={() => setMode('home')}
              disabled={submitting}
            >
              Back
            </button>
          </div>
        </form>
      )}
    </main>
  )
}
