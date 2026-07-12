export type Category = { id: string; name: string }

export type ListItem = {
  id: string
  name: string
  note?: string
  categoryId: string
  createdBy: string
  createdAt: number
}

export type SpinInput = {
  categories: Category[]
  selectedCategoryIds: string[]
  items: ListItem[]
  random?: () => number
}

export type SpinResult = { categoryId: string; categoryName: string; item: ListItem }

export type SpinSuccess = { ok: true; results: SpinResult[] }
export type SpinEmptyError = {
  ok: false
  emptyCategoryIds: string[]
  emptyCategoryNames: string[]
}

export type MemberRole = 'owner' | 'member'

export type UserProfile = {
  displayName: string
  email: string
  createdAt: number
}

export type Group = {
  id: string
  name: string
  joinCode: string
  ownerId: string
  categories: Category[]
  createdAt: number
}

export type Member = {
  uid: string
  role: MemberRole
  joinedAt: number
}

export type GroupEvent = {
  id: string
  title: string
  itemId?: string
  dateTime: number
  note?: string
  createdBy: string
  going: Record<string, true>
  createdAt: number
}
