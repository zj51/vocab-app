export function getLibraryLessons(vocabulary, unit) {
  return [
    ...new Set(
      vocabulary
        .filter((word) => unit === "ALL" || word.unit === unit)
        .map((word) => word.lesson)
        .filter(Boolean)
    ),
  ];
}

export function getLibraryGroups(vocabulary, unit, lesson) {
  return [
    ...new Set(
      vocabulary
        .filter((word) => (unit === "ALL" || word.unit === unit) && (lesson === "ALL" || word.lesson === lesson))
        .map((word) => word.group)
        .filter(Boolean)
    ),
  ];
}

export function matchesLibraryLocation(word, unit, lesson, group) {
  return (
    (unit === "ALL" || word.unit === unit) &&
    (lesson === "ALL" || word.lesson === lesson) &&
    (group === "ALL" || word.group === group)
  );
}
