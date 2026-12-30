
import { describe, it, expect } from 'vitest'
import { markDuplicates } from './markDuplicates'
import { validateCIN } from '../engine/validateCIN'
import { validateLLPIN } from '../engine/validateLLPIN'

describe('markDuplicates', () => {
  it('marks later occurrences without changing format validity', () => {
    const first = validateCIN('U12345MH2020PTC090868', {
      currentYear: 2026,
    })
    const second = validateCIN('U12345MH2020PTC090868', {
      currentYear: 2026,
    })

    const results = markDuplicates([first, second])

    expect(results[0].duplicate.isDuplicate).toBe(false)
    expect(results[1].duplicate.isDuplicate).toBe(true)
    expect(results[1].duplicate.duplicateOf).toBe(1)

    expect(results[0].formatStatus).toBe('VALID')
    expect(results[1].formatStatus).toBe('VALID')
  })

  it('detects duplicates after normalization', () => {
    const first = validateLLPIN('AAA-1111')
    const second = validateLLPIN('aaa1111')

    const results = markDuplicates([first, second])

    expect(results[1].duplicate.isDuplicate).toBe(true)
    expect(results[1].normalizedIdentifier).toBe('AAA-1111')
  })

  it('does not mark different identifier types as duplicates', () => {
    const cin = validateCIN('U12345MH2020PTC090868', {
      currentYear: 2026,
    })
    const llpin = validateLLPIN('AAA-1111')

    const results = markDuplicates([cin, llpin])

    expect(results[0].duplicate.isDuplicate).toBe(false)
    expect(results[1].duplicate.isDuplicate).toBe(false)
  })

  it('does not change registration status', () => {
    const first = validateLLPIN('AAA-1111')
    const second = validateLLPIN('AAA-1111')

    const results = markDuplicates([first, second])

    expect(results[0].registrationStatus).toBe('not_checked')
    expect(results[1].registrationStatus).toBe('not_checked')
  })

  it('does not mark empty identifiers as duplicates', () => {
    const first = validateLLPIN('')
    const second = validateLLPIN('')

    const results = markDuplicates([first, second])

    expect(results[0].duplicate.isDuplicate).toBe(false)
    expect(results[1].duplicate.isDuplicate).toBe(false)
  })
})
