import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore'
import { db } from '../lib/firebase'
import { generateJoinCode } from '../lib/joinCode'
import type { Category, Group } from '../types/models'

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'activities', name: 'Activities' },
  { id: 'food', name: 'Food' },
  { id: 'places', name: 'Places' },
]

function mapGroup(id: string, data: Record<string, unknown>): Group {
  return {
    id,
    name: String(data.name ?? ''),
    joinCode: String(data.joinCode ?? ''),
    ownerId: String(data.ownerId ?? ''),
    categories: (data.categories as Category[]) ?? [],
    createdAt:
      typeof data.createdAt === 'number'
        ? data.createdAt
        : data.createdAt && typeof data.createdAt === 'object' && 'toMillis' in data.createdAt
          ? Number((data.createdAt as { toMillis: () => number }).toMillis())
          : Date.now(),
  }
}

export async function addUserGroupLink(uid: string, groupId: string): Promise<void> {
  await setDoc(doc(db, 'users', uid, 'groupIds', groupId), {
    joinedAt: Date.now(),
  })
}

export async function createGroup(name: string, ownerId: string): Promise<Group> {
  const trimmed = name.trim()
  if (!trimmed) throw new Error('Group name is required')

  let joinCode = ''
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = generateJoinCode()
    const existing = await getDocs(query(collection(db, 'groups'), where('joinCode', '==', candidate)))
    if (existing.empty) {
      joinCode = candidate
      break
    }
  }
  if (!joinCode) throw new Error('Could not generate a unique join code')

  const groupRef = doc(collection(db, 'groups'))
  const createdAt = Date.now()
  const payload = {
    name: trimmed,
    joinCode,
    ownerId,
    categories: DEFAULT_CATEGORIES,
    createdAt,
  }
  await setDoc(groupRef, payload)
  await setDoc(doc(db, 'groups', groupRef.id, 'members', ownerId), {
    role: 'owner',
    joinedAt: createdAt,
  })
  await addUserGroupLink(ownerId, groupRef.id)
  return mapGroup(groupRef.id, payload)
}

export async function joinGroupByCode(rawCode: string, uid: string): Promise<Group> {
  const code = rawCode.trim().toUpperCase()
  if (!code) throw new Error('Group not found')

  const snaps = await getDocs(query(collection(db, 'groups'), where('joinCode', '==', code)))
  if (snaps.empty) throw new Error('Group not found')

  const groupDoc = snaps.docs[0]!
  const group = mapGroup(groupDoc.id, groupDoc.data() as Record<string, unknown>)

  const memberRef = doc(db, 'groups', group.id, 'members', uid)
  const memberSnap = await getDoc(memberRef)
  if (!memberSnap.exists()) {
    await setDoc(memberRef, { role: 'member', joinedAt: Date.now() })
  }
  await addUserGroupLink(uid, group.id)
  return group
}

export function subscribeUserGroups(uid: string, cb: (groups: Group[]) => void): Unsubscribe {
  const linksRef = collection(db, 'users', uid, 'groupIds')
  return onSnapshot(linksRef, async (linkSnap) => {
    const groups: Group[] = []
    for (const link of linkSnap.docs) {
      const groupSnap = await getDoc(doc(db, 'groups', link.id))
      if (groupSnap.exists()) {
        groups.push(mapGroup(groupSnap.id, groupSnap.data() as Record<string, unknown>))
      }
    }
    groups.sort((a, b) => a.name.localeCompare(b.name))
    cb(groups)
  })
}

export function subscribeGroup(groupId: string, cb: (group: Group | null) => void): Unsubscribe {
  return onSnapshot(doc(db, 'groups', groupId), (snap) => {
    if (!snap.exists()) {
      cb(null)
      return
    }
    cb(mapGroup(snap.id, snap.data() as Record<string, unknown>))
  })
}

export async function updateCategories(groupId: string, categories: Category[]): Promise<void> {
  await setDoc(doc(db, 'groups', groupId), { categories }, { merge: true })
}

export async function getMemberRole(
  groupId: string,
  uid: string,
): Promise<'owner' | 'member' | null> {
  const snap = await getDoc(doc(db, 'groups', groupId, 'members', uid))
  if (!snap.exists()) return null
  const role = snap.data().role
  return role === 'owner' || role === 'member' ? role : null
}
