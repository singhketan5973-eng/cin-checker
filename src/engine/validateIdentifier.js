
import { validateCIN } from './validateCIN'
import { validateLLPIN } from './validateLLPIN'

export function validateIdentifier(input, type, options = {}) {
  const normalizedType = String(type ?? '').trim().toUpperCase()

  if (normalizedType === 'CIN') {
    return validateCIN(input, options)
  }

  if (normalizedType === 'LLPIN') {
    return validateLLPIN(input)
  }

  return {
    originalInput: input ?? '',
    normalizedIdentifier: String(input ?? '').trim().toUpperCase(),
    type: normalizedType || 'UNKNOWN',
    formatStatus: 'INVALID',
    errors: ['Identifier type must be CIN or LLPIN.'],
    warnings: [],
    segments: {},
    interpretation: {
      status: 'UNKNOWN',
      notes: [],
    },
    registrationStatus: 'not_checked',
    duplicate: {
      isDuplicate: false,
      duplicateOf: null,
    },
  }
}
