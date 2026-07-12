import { useEffect, useState, type FormEvent } from 'react'
import { useOutletContext } from 'react-router-dom'
import { ErrorBanner } from '../../components/ErrorBanner'
import { createEvent, setGoing, subscribeEvents } from '../../services/events'
import { subscribeItems } from '../../services/items'
import type { GroupEvent, ListItem } from '../../types/models'
import type { GroupOutletContext } from './GroupLayout'

function toLocalInputValue(ms: number): string {
  const d = new Date(ms)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function EventsPage() {
  const { group, uid } = useOutletContext<GroupOutletContext>()
  const [events, setEvents] = useState<GroupEvent[]>([])
  const [items, setItems] = useState<ListItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [itemId, setItemId] = useState('')
  const [dateTime, setDateTime] = useState(toLocalInputValue(Date.now() + 86400000))
  const [note, setNote] = useState('')

  useEffect(() => subscribeEvents(group.id, setEvents), [group.id])
  useEffect(() => subscribeItems(group.id, setItems), [group.id])

  async function onCreate(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const selected = items.find((i) => i.id === itemId)
    const finalTitle = selected?.name ?? title.trim()
    if (!finalTitle) {
      setError('Title or list item is required')
      return
    }
    try {
      await createEvent(group.id, {
        title: finalTitle,
        itemId: selected?.id,
        dateTime: new Date(dateTime).getTime(),
        note,
        createdBy: uid,
      })
      setTitle('')
      setItemId('')
      setNote('')
    } catch {
      setError('Could not create event')
    }
  }

  async function onToggleGoing(event: GroupEvent) {
    setError(null)
    try {
      await setGoing(group.id, event.id, uid, !event.going[uid])
    } catch {
      setError('Could not update attendance')
    }
  }

  return (
    <div>
      <h2>Events</h2>
      {error ? <ErrorBanner message={error} onClose={() => setError(null)} /> : null}

      <form onSubmit={onCreate} style={{ display: 'grid', gap: '0.5rem', marginBottom: '2rem' }}>
        <label style={{ display: 'grid', gap: '0.25rem' }}>
          From list (optional)
          <select value={itemId} onChange={(e) => setItemId(e.target.value)}>
            <option value="">— Type a title instead —</option>
            {items.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
        </label>
        {!itemId ? (
          <input
            placeholder="Event title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        ) : null}
        <input
          type="datetime-local"
          required
          value={dateTime}
          onChange={(e) => setDateTime(e.target.value)}
        />
        <input placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        <button type="submit">Create event</button>
      </form>

      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.75rem' }}>
        {events.length === 0 ? (
          <p style={{ color: 'var(--muted)' }}>No events yet.</p>
        ) : (
          events.map((event) => {
            const goingCount = Object.keys(event.going).length
            const imIn = Boolean(event.going[uid])
            return (
              <li key={event.id} style={{ border: '1px solid var(--border)', padding: '1rem' }}>
                <strong>{event.title}</strong>
                <div style={{ color: 'var(--muted)' }}>
                  {new Date(event.dateTime).toLocaleString()} · {goingCount} going
                </div>
                {event.note ? <div>{event.note}</div> : null}
                <button
                  type="button"
                  className={imIn ? undefined : 'secondary'}
                  style={{ marginTop: '0.75rem' }}
                  onClick={() => void onToggleGoing(event)}
                >
                  {imIn ? "I'm in ✓" : "I'm in"}
                </button>
              </li>
            )
          })
        )}
      </ul>
    </div>
  )
}
