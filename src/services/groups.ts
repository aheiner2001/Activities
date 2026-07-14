import { generateJoinCode } from '../lib/joinCode'
import type { Category, Group } from '../types/models'

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'activities', name: 'Activities' },
  { id: 'food', name: 'Food' },
  { id: 'places', name: 'Places' },
]

const LS_GROUPS_KEY = 'ag_groups'
const LS_USER_GROUPS_PREFIX = 'ag_userGroups:'

function readAllGroups(): Group[] {
  try {
    const raw = localStorage.getItem(LS_GROUPS_KEY)
    if (!raw) return []
    return JSON.parse(raw) as Group[]
  } catch (e) {
    console.error('Failed to read groups', e)
    return []
  }
}

function writeAllGroups(groups: Group[]) {
  localStorage.setItem(LS_GROUPS_KEY, JSON.stringify(groups))
}

function mapGroup(id: string, data: Partial<Group>): Group {
  return {
    id,
    name: String(data.name ?? ''),
    joinCode: String(data.joinCode ?? ''),
    ownerId: String(data.ownerId ?? ''),
    categories: (data.categories as Category[]) ?? DEFAULT_CATEGORIES,
    createdAt: typeof data.createdAt === 'number' ? data.createdAt : Date.now(),
  }
}

export async function addUserGroupLink(uid: string, groupId: string): Promise<void> {
  try {
    const key = `${LS_USER_GROUPS_PREFIX}${uid}`
    const raw = localStorage.getItem(key)
    const arr = raw ? (JSON.parse(raw) as string[]) : []
    if (!arr.includes(groupId)) arr.push(groupId)
    localStorage.setItem(key, JSON.stringify(arr))
  } catch (e) {
    console.error('Failed to add user group link', e)
  }
}

export async function createGroup(name: string, ownerId: string): Promise<Group> {
  const trimmed = name.trim()
  if (!trimmed) throw new Error('Group name is required')

  const groups = readAllGroups()
  let joinCode = ''
  for (let attempt = 0; attempt < 20; attempt++) {
    const candidate = generateJoinCode()
    if (!groups.find((g) => g.joinCode === candidate)) {
      joinCode = candidate
      break
    }
  }
  if (!joinCode) throw new Error('Could not generate a unique join code')

  const id = `g-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const createdAt = Date.now()
  const payload: Group = {
    id,
    name: trimmed,
    joinCode,
    ownerId,
    categories: DEFAULT_CATEGORIES,
    createdAt,
  }
  groups.push(payload)
  writeAllGroups(groups)
  await addUserGroupLink(ownerId, id)
  return payload
}

export async function joinGroupByCode(rawCode: string, uid: string): Promise<Group> {
  const code = rawCode.trim().toUpperCase()
  if (!code) throw new Error('Group not found')

  const groups = readAllGroups()
  const group = groups.find((g) => g.joinCode === code)
  if (!group) throw new Error('Group not found')
  await addUserGroupLink(uid, group.id)
  return group
}

export function subscribeUserGroups(uid: string, cb: (groups: Group[]) => void): () => void {
  const raw = localStorage.getItem(`${LS_USER_GROUPS_PREFIX}${uid}`)
  const ids = raw ? (JSON.parse(raw) as string[]) : []
  const groups = readAllGroups().filter((g) => ids.includes(g.id))
  groups.sort((a, b) => a.name.localeCompare(b.name))
  cb(groups)
  return () => {
    // no-op for local storage
  }
}

export function subscribeGroup(groupId: string, cb: (group: Group | null) => void): () => void {
  const group = readAllGroups().find((g) => g.id === groupId) ?? null
  cb(group)
  return () => {
    // no-op
  }
}

export async function updateCategories(groupId: string, categories: Category[]): Promise<void> {
  const groups = readAllGroups()
  const idx = groups.findIndex((g) => g.id === groupId)
  if (idx === -1) throw new Error('Group not found')
  groups[idx] = { ...groups[idx], categories }
  writeAllGroups(groups)
}

export async function getMemberRole(groupId: string, uid: string): Promise<'owner' | 'member' | null> {
  const groups = readAllGroups()
  const group = groups.find((g) => g.id === groupId)
  if (!group) return null
  if (group.ownerId === uid) return 'owner'
  const raw = localStorage.getItem(`${LS_USER_GROUPS_PREFIX}${uid}`)
  const ids = raw ? (JSON.parse(raw) as string[]) : []
  return ids.includes(groupId) ? 'member' : null
}
