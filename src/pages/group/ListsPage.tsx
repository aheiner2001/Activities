import { useEffect, useState, type FormEvent } from 'react'
import { useOutletContext } from 'react-router-dom'
import { ErrorBanner } from '../../components/ErrorBanner'
import { updateCategories } from '../../services/groups'
import {
  addItem,
  canEditItem,
  deleteItem,
  subscribeItems,
  updateItem,
} from '../../services/items'
import type { ListItem } from '../../types/models'
import type { GroupOutletContext } from './GroupLayout'

export function ListsPage() {
  const { group, uid, isOwner } = useOutletContext<GroupOutletContext>()
  const [items, setItems] = useState<ListItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [note, setNote] = useState('')
  const [categoryId, setCategoryId] = useState(group.categories[0]?.id ?? '')
  const [newCategoryName, setNewCategoryName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editNote, setEditNote] = useState('')

  useEffect(() => {
    return subscribeItems(group.id, setItems)
  }, [group.id])

  useEffect(() => {
    if (!group.categories.find((c) => c.id === categoryId)) {
      setCategoryId(group.categories[0]?.id ?? '')
    }
  }, [group.categories, categoryId])

  async function onAdd(e: FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      await addItem(group.id, { name, note, categoryId, createdBy: uid })
      setName('')
      setNote('')
    } catch {
      setError('Could not add item')
    }
  }

  async function onSaveEdit(item: ListItem) {
    setError(null)
    try {
      await updateItem(group.id, item.id, { name: editName, note: editNote })
      setEditingId(null)
    } catch {
      setError('Could not update item')
    }
  }

  async function onDelete(itemId: string) {
    setError(null)
    try {
      await deleteItem(group.id, itemId)
    } catch {
      setError('Could not delete item')
    }
  }

  async function onAddCategory(e: FormEvent) {
    e.preventDefault()
    const trimmed = newCategoryName.trim()
    if (!trimmed) return
    setError(null)
    try {
      const id = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString(36)
      await updateCategories(group.id, [...group.categories, { id, name: trimmed }])
      setNewCategoryName('')
    } catch {
      setError('Could not add category')
    }
  }

  async function onRenameCategory(id: string, nextName: string) {
    const trimmed = nextName.trim()
    if (!trimmed) return
    setError(null)
    try {
      await updateCategories(
        group.id,
        group.categories.map((c) => (c.id === id ? { ...c, name: trimmed } : c)),
      )
    } catch {
      setError('Could not rename category')
    }
  }

  async function onRemoveCategory(id: string) {
    if (items.some((i) => i.categoryId === id)) {
      setError('Move or delete items first')
      return
    }
    setError(null)
    try {
      await updateCategories(
        group.id,
        group.categories.filter((c) => c.id !== id),
      )
    } catch {
      setError('Could not remove category')
    }
  }

  return (
    <div>
      {error ? <ErrorBanner message={error} onClose={() => setError(null)} /> : null}

      <form onSubmit={onAdd} style={{ display: 'grid', gap: '0.5rem', marginBottom: '2rem' }}>
        <h2 style={{ margin: 0 }}>Add item</h2>
        <input required placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <input placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
          {group.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button type="submit">Add</button>
      </form>

      {group.categories.map((cat) => {
        const catItems = items.filter((i) => i.categoryId === cat.id)
        return (
          <section key={cat.id} style={{ marginBottom: '1.5rem' }}>
            <h2 style={{ marginBottom: '0.5rem' }}>{cat.name}</h2>
            {catItems.length === 0 ? (
              <p style={{ color: 'var(--muted)' }}>No items yet.</p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.5rem' }}>
                {catItems.map((item) => {
                  const editable = canEditItem(item, uid, group.ownerId)
                  return (
                    <li key={item.id} style={{ border: '1px solid var(--border)', padding: '0.75rem' }}>
                      {editingId === item.id ? (
                        <div style={{ display: 'grid', gap: '0.5rem' }}>
                          <input value={editName} onChange={(e) => setEditName(e.target.value)} />
                          <input value={editNote} onChange={(e) => setEditNote(e.target.value)} />
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button type="button" onClick={() => void onSaveEdit(item)}>
                              Save
                            </button>
                            <button type="button" className="secondary" onClick={() => setEditingId(null)}>
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                          <div>
                            <strong>{item.name}</strong>
                            {item.note ? (
                              <div style={{ color: 'var(--muted)' }}>{item.note}</div>
                            ) : null}
                          </div>
                          {editable ? (
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <button
                                type="button"
                                className="secondary"
                                onClick={() => {
                                  setEditingId(item.id)
                                  setEditName(item.name)
                                  setEditNote(item.note ?? '')
                                }}
                              >
                                Edit
                              </button>
                              <button type="button" className="secondary" onClick={() => void onDelete(item.id)}>
                                Delete
                              </button>
                            </div>
                          ) : null}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        )
      })}

      {isOwner ? (
        <section style={{ marginTop: '2rem', borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
          <h2>Categories (owner)</h2>
          <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gap: '0.75rem' }}>
            {group.categories.map((c) => (
              <li key={c.id} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <input
                  defaultValue={c.name}
                  onBlur={(e) => {
                    if (e.target.value.trim() !== c.name) void onRenameCategory(c.id, e.target.value)
                  }}
                />
                <button type="button" className="secondary" onClick={() => void onRemoveCategory(c.id)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
          <form onSubmit={onAddCategory} style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
            <input
              placeholder="New category"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
            />
            <button type="submit">Add category</button>
          </form>
        </section>
      ) : null}
    </div>
  )
}
