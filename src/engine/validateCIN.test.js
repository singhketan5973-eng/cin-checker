
import { describe, it, expect } from 'vitest'
import { validateCIN } from './validateCIN'

describe('validateCIN', () => {
  it('accepts a structurally valid CIN', () => {
    const result = validateCIN('U12345MH2020PTC090868', {
      currentYear: 2026,
    })

    expect(result.formatStatus).toBe('VALID')
    expect(result.type).toBe('CIN')
    expect(result.errors).toHaveLength(0)
    expect(result.segments.listingIndicator.value).toBe('U')
    expect(result.segments.industryCode.value).toBe('12345')
    expect(result.segments.stateCode.meaning).toBe('Maharashtra')
    expect(result.segments.incorporationYear.value).toBe('2020')
    expect(result.segments.ownershipCode.value).toBe('PTC')
    expect(result.segments.registrationNumber.value).toBe('090868')
  })

  it('normalizes lowercase and surrounding/internal whitespace', () => {
    const result = validateCIN(' u12345mh2020ptc090868 ', {
      currentYear: 2026,
    })

    expect(result.originalInput).toBe(' u12345mh2020ptc090868 ')
    expect(result.normalizedIdentifier).toBe('U12345MH2020PTC090868')
    expect(result.formatStatus).toBe('VALID')
  })

  it('rejects an identifier with an incorrect length', () => {
    const result = validateCIN('U12345MH2020PTC09086', {
      currentYear: 2026,
    })

    expect(result.formatStatus).toBe('INVALID')
    expect(result.errors).toContain(
      'CIN must contain exactly 21 characters. Received 20.',
    )
  })

  it('reports invalid characters in individual segments', () => {
    const result = validateCIN('X12A45M12020P1C09A868', {
      currentYear: 2026,
    })

    expect(result.formatStatus).toBe('INVALID')
    expect(result.errors.length).toBeGreaterThan(0)
    expect(result.errors.some((error) => error.includes('Listing indicator')))
      .toBe(true)
    expect(result.errors.some((error) => error.includes('Industry code')))
      .toBe(true)
    expect(result.errors.some((error) => error.includes('State code')))
      .toBe(true)
    expect(result.errors.some((error) => error.includes('Ownership code')))
      .toBe(true)
    expect(
      result.errors.some((error) => error.includes('registration number')),
    ).toBe(true)
  })

  it('rejects a zero incorporation year', () => {
    const result = validateCIN('U12345MH0000PTC090868', {
      currentYear: 2026,
    })

    expect(result.formatStatus).toBe('INVALID')
    expect(result.errors).toContain('Incorporation year cannot be 0000.')
  })

  it('rejects a future incorporation year', () => {
    const result = validateCIN('U12345MH2099PTC090868', {
      currentYear: 2026,
    })

    expect(result.formatStatus).toBe('INVALID')
    expect(result.errors.some((error) => error.includes('future'))).toBe(true)
  })

  it('keeps unknown state and ownership mappings structurally valid', () => {
    const result = validateCIN('U12345ZZ2020XYZ090868', {
      currentYear: 2026,
    })

    expect(result.formatStatus).toBe('VALID')
    expect(result.interpretation.status).toBe('UNKNOWN')
    expect(result.segments.stateCode.status).toBe('UNKNOWN')
    expect(result.segments.ownershipCode.status).toBe('UNKNOWN')
    expect(result.warnings.some((warning) => warning.includes('ZZ'))).toBe(true)
    expect(result.warnings.some((warning) => warning.includes('XYZ'))).toBe(true)
  })

  it('does not claim registration or current listing verification', () => {
    const result = validateCIN('L12345MH2020PTC090868', {
      currentYear: 2026,
    })

    expect(result.formatStatus).toBe('VALID')
    expect(result.registrationStatus).toBe('not_checked')
    expect(result.segments.listingIndicator.meaning).toContain('encoded in CIN')
    expect(result.segments.listingIndicator.note).toContain(
      'does not verify current',
    )
  })

  it('does not treat duplicate detection as format validation', () => {
    const first = validateCIN('U12345MH2020PTC090868', {
      currentYear: 2026,
    })
    const second = validateCIN('U12345MH2020PTC090868', {
      currentYear: 2026,
    })

    expect(first.formatStatus).toBe('VALID')
    expect(second.formatStatus).toBe('VALID')
    expect(first.registrationStatus).toBe('not_checked')
    expect(second.registrationStatus).toBe('not_checked')
  })
})
