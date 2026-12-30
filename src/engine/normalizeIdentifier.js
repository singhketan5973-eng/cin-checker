
export function normalizeCIN(input) {
  const originalInput = input ?? ''
  const normalizedIdentifier = String(originalInput)
    .trim()
    .replace(/\s+/g, '')
    .toUpperCase()

  return {
    originalInput,
    normalizedIdentifier,
  }
}

export function normalizeLLPIN(input) {
  const originalInput = input ?? ''

  let normalizedIdentifier = String(originalInput)
    .trim()
    .toUpperCase()

  // Accept the canonical hyphen only in its expected position.
  if (/^[A-Z]{3}-[0-9]{4}$/.test(normalizedIdentifier)) {
    normalizedIdentifier = normalizedIdentifier.replace('-', '')
  }

  // Display all structurally valid LLPINs canonically.
  if (/^[A-Z]{3}[0-9]{4}$/.test(normalizedIdentifier)) {
    normalizedIdentifier =
      `${normalizedIdentifier.slice(0, 3)}-${normalizedIdentifier.slice(3)}`
  }

  return {
    originalInput,
    normalizedIdentifier,
  }
}
