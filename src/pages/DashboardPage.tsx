import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ErrorBanner } from '../components/ErrorBanner'
import { useAuth } from '../hooks/useAuth'
import { createGroup, joinGroupByCode, subscribeUserGroups } from '../services/groups'
import type { Group } from '../types/models'

export function DashboardPage() {
  const { user, signOutUser } = useAuth()
  const navigate = useNavigate()
  const [groups, setGroups] = useState<Group[]>([])
  const [error, setError] = useState<string | null>(null)
  const [createName, setCreateName] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!user) return
    return subscribeUserGroups(user.uid, setGroups)
  }, [user])

  async function onCreate(e: FormEvent) {
    e.preventDefault()
    if (!user) return
    setBusy(true)
    setError(null)
    try {
      const group = await createGroup(createName, user.uid)
      setCreateName('')
      navigate(`/group/${group.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create group')
    } finally {
      setBusy(false)
    }
  }

  async function onJoin(e: FormEvent) {
    e.preventDefault()
    if (!user) return
    setBusy(true)
    setError(null)
    try {
      const group = await joinGroupByCode(joinCode, user.uid)
      setJoinCode('')
      navigate(`/group/${group.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join group')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: '2rem' }}>
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          marginBottom: '2rem',
          borderBottom: '1px solid var(--border)',
          paddingBottom: '1rem',
        }}
      >
        <h1 style={{ margin: 0 }}>Activity Groups</h1>
        <button type="button" className="secondary" onClick={() => void signOutUser()}>
          Sign out
        </button>
      </header>

      {error ? <ErrorBanner message={error} onClose={() => setError(null)} /> : null}

      <section style={{ marginBottom: '2rem' }}>
        <h2>Your groups</h2>
        {groups.length === 0 ? (
          <p style={{ color: 'var(--muted)' }}>No groups yet. Create one or join with a code.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.5rem' }}>
            {groups.map((g) => (
              <li key={g.id} style={{ border: '1px solid var(--border)', padding: '0.75rem 1rem' }}>
                <Link to={`/group/${g.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <strong>{g.name}</strong>
                  <span style={{ color: 'var(--muted)', marginLeft: '0.75rem' }}>Code: {g.joinCode}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        style={{
          display: 'grid',
          gap: '1.5rem',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        }}
      >
        <form onSubmit={onCreate} style={{ display: 'grid', gap: '0.5rem' }}>
          <h2 style={{ margin: 0 }}>Create group</h2>
          <input
            required
            placeholder="Group name"
            value={createName}
            onChange={(e) => setCreateName(e.target.value)}
          />
          <button type="submit" disabled={busy}>
            Create
          </button>
        </form>

        <form onSubmit={onJoin} style={{ display: 'grid', gap: '0.5rem' }}>
          <h2 style={{ margin: 0 }}>Join group</h2>
          <input
            required
            placeholder="Join code"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
          />
          <button type="submit" disabled={busy}>
            Join
          </button>
        </form>
      </section>
    </main>
  )
}
