export function reorderWords(words, fromIndex, toIndex) {
  if (
    !Array.isArray(words) ||
    !Number.isInteger(fromIndex) ||
    !Number.isInteger(toIndex) ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= words.length ||
    toIndex >= words.length ||
    fromIndex === toIndex
  )
    return words;

  const reordered = [...words];
  [reordered[fromIndex], reordered[toIndex]] = [reordered[toIndex], reordered[fromIndex]];
  return reordered;
}
