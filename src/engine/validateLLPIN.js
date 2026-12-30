
import { normalizeLLPIN } from './normalizeIdentifier'

export function validateLLPIN(input) {
  const { originalInput, normalizedIdentifier } = normalizeLLPIN(input)

  const errors = []
  const warnings = []
  const segments = {}

  if (!normalizedIdentifier) {
    errors.push('LLPIN is required.')
  } else {
    const compactValue = normalizedIdentifier.replace('-', '')

    if (normalizedIdentifier.includes('-')) {
      if (!/^[A-Z]{3}-[0-9]{4}$/.test(normalizedIdentifier)) {
        errors.push(
          'LLPIN must use three letters, a hyphen, and four digits (AAA-1111).',
        )
      }
    } else if (!/^[A-Z]{3}[0-9]{4}$/.test(normalizedIdentifier)) {
      errors.push(
        'LLPIN must contain three letters followed by four digits.',
      )
    }

    if (compactValue.length === 7) {
      const series = compactValue.slice(0, 3)
      const serialComponent = compactValue.slice(3, 7)

      if (!/^[A-Z]{3}$/.test(series)) {
        errors.push('LLPIN series must contain three letters.')
      }

      if (!/^[0-9]{4}$/.test(serialComponent)) {
        errors.push('LLPIN serial component must contain four digits.')
      }

      segments.series = {
        value: series,
        meaning: null,
        status: /^[A-Z]{3}$/.test(series)
          ? 'STRUCTURALLY_VALID'
          : 'INVALID',
      }

      segments.serialComponent = {
        value: serialComponent,
        meaning: null,
        status: /^[0-9]{4}$/.test(serialComponent)
          ? 'STRUCTURALLY_VALID'
          : 'INVALID',
      }
    }
  }

  warnings.push(
    'LLPIN registration and current LLP status have not been checked.',
  )

  return {
    originalInput,
    normalizedIdentifier,
    type: 'LLPIN',
    formatStatus: errors.length === 0 ? 'VALID' : 'INVALID',
    errors,
    warnings,
    segments,
    interpretation: {
      status: 'BASIC',
      notes: [
        'The LLPIN series and serial component are shown without assigning unsupported meanings.',
      ],
    },
    registrationStatus: 'not_checked',
    duplicate: {
      isDuplicate: false,
      duplicateOf: null,
    },
  }
}
