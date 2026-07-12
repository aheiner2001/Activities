import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { ErrorBanner } from '../../components/ErrorBanner'
import { spinCategories } from '../../lib/spin'
import { subscribeItems } from '../../services/items'
import type { ListItem, SpinResult } from '../../types/models'
import type { GroupOutletContext } from './GroupLayout'

export function SpinPage() {
  const { group } = useOutletContext<GroupOutletContext>()
  const [items, setItems] = useState<ListItem[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<SpinResult[] | null>(null)

  useEffect(() => subscribeItems(group.id, setItems), [group.id])

  useEffect(() => {
    setSelected(group.categories.map((c) => c.id))
  }, [group.categories])

  const counts = useMemo(() => {
    const map = new Map<string, number>()
    for (const c of group.categories) map.set(c.id, 0)
    for (const item of items) map.set(item.categoryId, (map.get(item.categoryId) ?? 0) + 1)
    return map
  }, [group.categories, items])

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  function onSpin() {
    setError(null)
    const outcome = spinCategories({
      categories: group.categories,
      selectedCategoryIds: selected,
      items,
    })
    if (!outcome.ok) {
      setResults(null)
      setError(`Empty categories: ${outcome.emptyCategoryNames.join(', ')}`)
      return
    }
    setResults(outcome.results)
  }

  return (
    <div>
      <h2>Spin</h2>
      <p style={{ color: 'var(--muted)' }}>Choose categories, then spin for one pick each.</p>
      {error ? <ErrorBanner message={error} onClose={() => setError(null)} /> : null}

      <div style={{ display: 'grid', gap: '0.5rem', marginBottom: '1rem' }}>
        {group.categories.map((c) => (
          <label key={c.id} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <input
              type="checkbox"
              checked={selected.includes(c.id)}
              onChange={() => toggle(c.id)}
            />
            <span>
              {c.name} <span style={{ color: 'var(--muted)' }}>({counts.get(c.id) ?? 0})</span>
            </span>
          </label>
        ))}
      </div>

      <button type="button" onClick={onSpin} disabled={selected.length === 0}>
        Spin
      </button>

      {results ? (
        <ul
          style={{
            listStyle: 'none',
            padding: 0,
            marginTop: '1.5rem',
            display: 'grid',
            gap: '0.75rem',
            animation: 'fadeIn 0.35s ease',
          }}
        >
          {results.map((r) => (
            <li key={r.categoryId} style={{ border: '1px solid var(--border)', padding: '1rem' }}>
              <div style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>{r.categoryName}</div>
              <strong style={{ fontSize: '1.25rem' }}>{r.item.name}</strong>
              {r.item.note ? <div style={{ color: 'var(--muted)' }}>{r.item.note}</div> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
