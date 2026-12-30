
export function markDuplicates(results) {
  const firstOccurrences = new Map()

  return results.map((result, index) => {
    const identifier = result.normalizedIdentifier
    const type = result.type

    if (!identifier) {
      return {
        ...result,
        duplicate: {
          isDuplicate: false,
          duplicateOf: null,
        },
      }
    }

    const key = `${type}:${identifier}`

    if (firstOccurrences.has(key)) {
      return {
        ...result,
        duplicate: {
          isDuplicate: true,
          duplicateOf: firstOccurrences.get(key) + 1,
        },
      }
    }

    firstOccurrences.set(key, index)

    return {
      ...result,
      duplicate: {
        isDuplicate: false,
        duplicateOf: null,
      },
    }
  })
}
