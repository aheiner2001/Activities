import { describe, it, expect } from 'vitest'
import { generateJoinCode } from './joinCode'

describe('generateJoinCode', () => {
  it('returns length 6 by default', () => {
    expect(generateJoinCode()).toHaveLength(6)
  })

  it('uses only uppercase letters and digits', () => {
    const code = generateJoinCode(20)
    expect(code).toMatch(/^[A-Z0-9]+$/)
  })

  it('respects custom length', () => {
    expect(generateJoinCode(8)).toHaveLength(8)
  })
})
