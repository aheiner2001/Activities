import type { SpinInput, SpinSuccess, SpinEmptyError, ListItem } from '../types/models'

export function spinCategories(input: SpinInput): SpinSuccess | SpinEmptyError {
  const random = input.random ?? Math.random
  const emptyCategoryIds: string[] = []
  const emptyCategoryNames: string[] = []
  const pools = new Map<string, ListItem[]>()

  for (const id of input.selectedCategoryIds) {
    const cat = input.categories.find((c) => c.id === id)
    if (!cat) continue
    const pool = input.items.filter((i) => i.categoryId === id)
    pools.set(id, pool)
    if (pool.length === 0) {
      emptyCategoryIds.push(id)
      emptyCategoryNames.push(cat.name)
    }
  }

  if (emptyCategoryIds.length > 0) {
    return { ok: false, emptyCategoryIds, emptyCategoryNames }
  }

  const results = input.selectedCategoryIds.flatMap((id) => {
    const cat = input.categories.find((c) => c.id === id)
    const pool = pools.get(id) ?? []
    if (!cat || pool.length === 0) return []
    const index = Math.floor(random() * pool.length)
    return [{ categoryId: id, categoryName: cat.name, item: pool[index]! }]
  })

  return { ok: true, results }
}
