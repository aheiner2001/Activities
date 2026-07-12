import {
  addDoc,
  collection,
  deleteField,
  doc,
  onSnapshot,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore'
import { db } from '../lib/firebase'
import type { GroupEvent } from '../types/models'

function mapEvent(id: string, data: Record<string, unknown>): GroupEvent {
  const goingRaw = (data.going as Record<string, boolean> | undefined) ?? {}
  const going: Record<string, true> = {}
  for (const [k, v] of Object.entries(goingRaw)) {
    if (v) going[k] = true
  }
  return {
    id,
    title: String(data.title ?? ''),
    itemId: data.itemId ? String(data.itemId) : undefined,
    dateTime: typeof data.dateTime === 'number' ? data.dateTime : Date.now(),
    note: data.note ? String(data.note) : undefined,
    createdBy: String(data.createdBy ?? ''),
    going,
    createdAt: typeof data.createdAt === 'number' ? data.createdAt : Date.now(),
  }
}

export function subscribeEvents(
  groupId: string,
  cb: (events: GroupEvent[]) => void,
): Unsubscribe {
  return onSnapshot(collection(db, 'groups', groupId, 'events'), (snap) => {
    const events = snap.docs.map((d) => mapEvent(d.id, d.data() as Record<string, unknown>))
    events.sort((a, b) => a.dateTime - b.dateTime)
    cb(events)
  })
}

export async function createEvent(
  groupId: string,
  data: {
    title: string
    itemId?: string
    dateTime: number
    note?: string
    createdBy: string
  },
): Promise<void> {
  await addDoc(collection(db, 'groups', groupId, 'events'), {
    title: data.title.trim(),
    itemId: data.itemId ?? null,
    dateTime: data.dateTime,
    note: data.note?.trim() || null,
    createdBy: data.createdBy,
    going: { [data.createdBy]: true },
    createdAt: Date.now(),
  })
}

export async function setGoing(
  groupId: string,
  eventId: string,
  uid: string,
  going: boolean,
): Promise<void> {
  await updateDoc(doc(db, 'groups', groupId, 'events', eventId), {
    [`going.${uid}`]: going ? true : deleteField(),
  })
}
