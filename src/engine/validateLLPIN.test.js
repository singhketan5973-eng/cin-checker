
import { describe, it, expect } from 'vitest'
import { validateLLPIN } from './validateLLPIN'

describe('validateLLPIN', () => {
  it('accepts the canonical LLPIN format', () => {
    const result = validateLLPIN('AAA-1111')

    expect(result.formatStatus).toBe('VALID')
    expect(result.normalizedIdentifier).toBe('AAA-1111')
    expect(result.segments.series.value).toBe('AAA')
    expect(result.segments.serialComponent.value).toBe('1111')
  })

  it('accepts LLPIN without a hyphen and normalizes it', () => {
    const result = validateLLPIN('AAA1111')

    expect(result.formatStatus).toBe('VALID')
    expect(result.normalizedIdentifier).toBe('AAA-1111')
  })

  it('normalizes lowercase and surrounding whitespace', () => {
    const result = validateLLPIN(' aaa1111 ')

    expect(result.originalInput).toBe(' aaa1111 ')
    expect(result.normalizedIdentifier).toBe('AAA-1111')
    expect(result.formatStatus).toBe('VALID')
  })

  it('rejects an incorrect series length', () => {
    const result = validateLLPIN('AA1111')

    expect(result.formatStatus).toBe('INVALID')
    expect(result.errors.length).toBeGreaterThan(0)
  })

  it('rejects non-numeric serial components', () => {
    const result = validateLLPIN('AAA-11B1')

    expect(result.formatStatus).toBe('INVALID')
    expect(result.errors.some((error) => error.includes('digits'))).toBe(true)
  })

  it('rejects a misplaced hyphen', () => {
    const result = validateLLPIN('AA-A1111')

    expect(result.formatStatus).toBe('INVALID')
  })

  it('does not invent meanings for LLPIN segments', () => {
    const result = validateLLPIN('AAA-1111')

    expect(result.segments.series.meaning).toBeNull()
    expect(result.segments.serialComponent.meaning).toBeNull()
    expect(result.interpretation.status).toBe('BASIC')
  })

  it('does not claim MCA registration verification', () => {
    const result = validateLLPIN('AAA-1111')

    expect(result.registrationStatus).toBe('not_checked')
  })
})
