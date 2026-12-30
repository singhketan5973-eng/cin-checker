
import { OWNERSHIP_CODES } from '../constants/ownershipCodes'
import { STATE_CODES } from '../constants/stateCodes'
import { normalizeCIN } from './normalizeIdentifier'

export function validateCIN(input, options = {}) {
  const { currentYear = new Date().getFullYear() } = options

  const { originalInput, normalizedIdentifier } = normalizeCIN(input)

  const errors = []
  const warnings = []
  const segments = {}
  const interpretation = {
    status: 'UNKNOWN',
    notes: [],
  }

  if (!normalizedIdentifier) {
    errors.push('CIN is required.')
  } else if (normalizedIdentifier.length !== 21) {
    errors.push(
      `CIN must contain exactly 21 characters. Received ${normalizedIdentifier.length}.`,
    )
  }

  // Only parse positional segments when the length is correct.
  if (normalizedIdentifier.length === 21) {
    const listingIndicator = normalizedIdentifier.slice(0, 1)
    const industryCode = normalizedIdentifier.slice(1, 6)
    const stateCode = normalizedIdentifier.slice(6, 8)
    const incorporationYear = normalizedIdentifier.slice(8, 12)
    const ownershipCode = normalizedIdentifier.slice(12, 15)
    const registrationNumber = normalizedIdentifier.slice(15, 21)

    if (!['L', 'U'].includes(listingIndicator)) {
      errors.push(
        'Listing indicator must be L or U at character position 1.',
      )
    }

    if (!/^\d{5}$/.test(industryCode)) {
      errors.push(
        'Industry code must contain five digits at positions 2–6.',
      )
    }

    if (!/^[A-Z]{2}$/.test(stateCode)) {
      errors.push(
        'State code must contain two letters at positions 7–8.',
      )
    }

    if (!/^\d{4}$/.test(incorporationYear)) {
      errors.push(
        'Incorporation year must contain four digits at positions 9–12.',
      )
    } else {
      const year = Number(incorporationYear)

      if (year === 0) {
        errors.push('Incorporation year cannot be 0000.')
      } else if (year > currentYear) {
        errors.push(
          `Incorporation year cannot be in the future (${currentYear} is the current year).`,
        )
      }
    }

    if (!/^[A-Z]{3}$/.test(ownershipCode)) {
      errors.push(
        'Ownership code must contain three letters at positions 13–15.',
      )
    }

    if (!/^\d{6}$/.test(registrationNumber)) {
      errors.push(
        'ROC registration number must contain six digits at positions 16–21.',
      )
    }

    // Expose the segments even when individual segments are invalid.
    segments.listingIndicator = {
      value: listingIndicator,
      meaning:
        listingIndicator === 'L'
          ? 'Listed indicator encoded in CIN'
          : listingIndicator === 'U'
            ? 'Unlisted indicator encoded in CIN'
            : null,
      status: ['L', 'U'].includes(listingIndicator)
        ? 'RECOGNIZED'
        : 'INVALID',
      note: 'This does not verify current stock-exchange listing status.',
    }

    segments.industryCode = {
      value: industryCode,
      scheme: 'NIC-2004',
      meaning: null,
      status: /^\d{5}$/.test(industryCode)
        ? 'NOT_INTERPRETED'
        : 'INVALID',
    }

    const stateMeaning = STATE_CODES[stateCode]

    segments.stateCode = {
      value: stateCode,
      meaning: stateMeaning ?? null,
      status: !/^[A-Z]{2}$/.test(stateCode)
        ? 'INVALID'
        : stateMeaning
          ? 'RECOGNIZED'
          : 'UNKNOWN',
    }

    const yearIsValid =
  /^\d{4}$/.test(incorporationYear) &&
  Number(incorporationYear) >= 1 &&
  Number(incorporationYear) <= currentYear

segments.incorporationYear = {
  value: incorporationYear,
  status: yearIsValid ? 'STRUCTURALLY_VALID' : 'INVALID',
}

    const ownership = OWNERSHIP_CODES[ownershipCode]

    segments.ownershipCode = {
      value: ownershipCode,
      meaning: ownership?.meaning ?? null,
      historical: ownership?.historical ?? false,
      status: !/^[A-Z]{3}$/.test(ownershipCode)
        ? 'INVALID'
        : ownership
          ? 'RECOGNIZED'
          : 'UNKNOWN',
    }

    segments.registrationNumber = {
      value: registrationNumber,
      status: /^\d{6}$/.test(registrationNumber)
        ? 'STRUCTURALLY_VALID'
        : 'INVALID',
    }

    if (/^[A-Z]{2}$/.test(stateCode) && !stateMeaning) {
      warnings.push(
        `State code "${stateCode}" has no verified mapping in the current reference data.`,
      )
    }

    if (/^[A-Z]{3}$/.test(ownershipCode) && !ownership) {
      warnings.push(
        `Ownership code "${ownershipCode}" is not present in the documented reference mappings.`,
      )
    }

    if (/^\d{5}$/.test(industryCode)) {
      warnings.push(
        'The NIC-2004 industry code is structurally valid but has not been decoded.',
      )
    }

    if (ownership?.historical) {
      warnings.push(
        'NPL is a historical Section 25 company designation.',
      )
    }

    interpretation.status =
      stateMeaning && ownership ? 'RECOGNIZED' : 'UNKNOWN'

    interpretation.notes.push(
      'Segment interpretation is based only on the available reference mappings.',
    )
  }

  warnings.push(
    'MCA registration and current company status have not been checked.',
  )

  return {
    originalInput,
    normalizedIdentifier,
    type: 'CIN',
    formatStatus: errors.length === 0 ? 'VALID' : 'INVALID',
    errors,
    warnings,
    segments,
    interpretation,
    registrationStatus: 'not_checked',
    duplicate: {
      isDuplicate: false,
      duplicateOf: null,
    },
  }
}
