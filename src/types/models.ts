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
