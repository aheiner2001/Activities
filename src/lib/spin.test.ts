import { describe, it, expect } from 'vitest'
import { spinCategories } from './spin'
import type { Category, ListItem } from '../types/models'

const categories: Category[] = [
  { id: 'c1', name: 'Activities' },
  { id: 'c2', name: 'Food' },
  { id: 'c3', name: 'Places' },
]

const items: ListItem[] = [
  { id: 'i1', name: 'Hike', categoryId: 'c1', createdBy: 'u', createdAt: 1 },
  { id: 'i2', name: 'Bike', categoryId: 'c1', createdBy: 'u', createdAt: 1 },
  { id: 'i3', name: 'Tacos', categoryId: 'c2', createdBy: 'u', createdAt: 1 },
]

describe('spinCategories', () => {
  it('returns one result per selected category', () => {
    const result = spinCategories({
      categories,
      selectedCategoryIds: ['c1', 'c2'],
      items,
      random: () => 0,
    })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.results).toHaveLength(2)
      expect(result.results[0]!.item.name).toBe('Hike')
      expect(result.results[1]!.item.name).toBe('Tacos')
    }
  })

  it('fails when a selected category has no items', () => {
    const result = spinCategories({
      categories,
      selectedCategoryIds: ['c1', 'c3'],
      items,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.emptyCategoryIds).toEqual(['c3'])
      expect(result.emptyCategoryNames).toEqual(['Places'])
    }
  })

  it('ignores unselected categories even if empty', () => {
    const result = spinCategories({
      categories,
      selectedCategoryIds: ['c2'],
      items,
      random: () => 0,
    })
    expect(result.ok).toBe(true)
  })
})
