import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'
import type { User } from 'firebase/auth'
import { db } from '../lib/firebase'

export async function ensureUserProfile(user: User): Promise<void> {
  const ref = doc(db, 'users', user.uid)
  const snap = await getDoc(ref)
  if (snap.exists()) return
  await setDoc(ref, {
    displayName: user.displayName ?? user.email?.split('@')[0] ?? 'User',
    email: user.email ?? '',
    createdAt: serverTimestamp(),
  })
}
