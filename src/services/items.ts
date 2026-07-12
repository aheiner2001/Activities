import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore'
import { db } from '../lib/firebase'
import type { ListItem } from '../types/models'

function mapItem(id: string, data: Record<string, unknown>): ListItem {
  return {
    id,
    name: String(data.name ?? ''),
    note: data.note ? String(data.note) : undefined,
    categoryId: String(data.categoryId ?? ''),
    createdBy: String(data.createdBy ?? ''),
    createdAt:
      typeof data.createdAt === 'number'
        ? data.createdAt
        : Date.now(),
  }
}

export function canEditItem(
  item: { createdBy: string },
  uid: string,
  ownerId: string,
): boolean {
  return item.createdBy === uid || uid === ownerId
}

export function subscribeItems(groupId: string, cb: (items: ListItem[]) => void): Unsubscribe {
  return onSnapshot(collection(db, 'groups', groupId, 'items'), (snap) => {
    const items = snap.docs.map((d) => mapItem(d.id, d.data() as Record<string, unknown>))
    items.sort((a, b) => a.name.localeCompare(b.name))
    cb(items)
  })
}

export async function addItem(
  groupId: string,
  data: { name: string; note?: string; categoryId: string; createdBy: string },
): Promise<void> {
  await addDoc(collection(db, 'groups', groupId, 'items'), {
    name: data.name.trim(),
    note: data.note?.trim() || null,
    categoryId: data.categoryId,
    createdBy: data.createdBy,
    createdAt: Date.now(),
  })
}

export async function updateItem(
  groupId: string,
  itemId: string,
  patch: { name?: string; note?: string; categoryId?: string },
): Promise<void> {
  const payload: Record<string, unknown> = {}
  if (patch.name !== undefined) payload.name = patch.name.trim()
  if (patch.note !== undefined) payload.note = patch.note.trim() || null
  if (patch.categoryId !== undefined) payload.categoryId = patch.categoryId
  await updateDoc(doc(db, 'groups', groupId, 'items', itemId), payload)
}

export async function deleteItem(groupId: string, itemId: string): Promise<void> {
  await deleteDoc(doc(db, 'groups', groupId, 'items', itemId))
}
