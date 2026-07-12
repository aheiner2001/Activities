import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useParams } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { getMemberRole, subscribeGroup } from '../../services/groups'
import type { Group } from '../../types/models'

export type GroupOutletContext = {
  group: Group
  uid: string
  isOwner: boolean
}

export function GroupLayout() {
  const { groupId } = useParams<{ groupId: string }>()
  const { user } = useAuth()
  const [group, setGroup] = useState<Group | null>(null)
  const [isMember, setIsMember] = useState<boolean | null>(null)
  const [isOwner, setIsOwner] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!groupId || !user) return
    let active = true
    void getMemberRole(groupId, user.uid).then((role) => {
      if (!active) return
      setIsMember(role !== null)
      setIsOwner(role === 'owner')
      setLoading(false)
    })
    const unsub = subscribeGroup(groupId, setGroup)
    return () => {
      active = false
      unsub()
    }
  }, [groupId, user])

  if (loading || !user) return <p style={{ padding: '2rem' }}>Loading…</p>

  if (!isMember || !group) {
    return (
      <main style={{ padding: '2rem' }}>
        <p>Not a member of this group.</p>
        <Link to="/">Back to dashboard</Link>
      </main>
    )
  }

  const linkStyle = ({ isActive }: { isActive: boolean }) => ({
    color: isActive ? 'var(--accent)' : 'var(--fg)',
    fontWeight: isActive ? 700 : 400,
    textDecoration: 'none',
    borderBottom: isActive ? '2px solid var(--accent)' : '2px solid transparent',
    paddingBottom: '0.25rem',
  })

  return (
    <main style={{ maxWidth: 840, margin: '0 auto', padding: '2rem' }}>
      <header style={{ marginBottom: '1.5rem' }}>
        <Link to="/" style={{ color: 'var(--muted)' }}>
          ← Dashboard
        </Link>
        <h1 style={{ marginBottom: '0.25rem' }}>{group.name}</h1>
        <p style={{ color: 'var(--muted)', marginTop: 0 }}>Join code: {group.joinCode}</p>
        <nav style={{ display: 'flex', gap: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
          <NavLink to={`/group/${group.id}`} end style={linkStyle}>
            Lists
          </NavLink>
          <NavLink to={`/group/${group.id}/spin`} style={linkStyle}>
            Spin
          </NavLink>
          <NavLink to={`/group/${group.id}/events`} style={linkStyle}>
            Events
          </NavLink>
        </nav>
      </header>
      <Outlet context={{ group, uid: user.uid, isOwner } satisfies GroupOutletContext} />
    </main>
  )
}
