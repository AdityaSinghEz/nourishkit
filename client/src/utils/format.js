const TAG_LABELS = {
  'high-protein': 'High Protein',
  'weight-loss': 'Weight Loss',
  bulking: 'Bulking',
  'healthy-snack': 'Healthy Snack',
  recovery: 'Recovery',
  'low-calorie': 'Low Calorie',
  vegetarian: 'Vegetarian',
  quick: 'Quick Meals',
  budget: 'Budget',
};

const CATEGORY_LABELS = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
  smoothie: 'Smoothie',
  dessert: 'Dessert',
};

export const CATEGORIES = Object.keys(CATEGORY_LABELS);

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'protein', label: 'Most protein' },
  { value: 'calories', label: 'Fewest calories' },
  { value: 'prep', label: 'Quickest' },
  { value: 'title', label: 'A to Z' },
];

/** "high-protein" -> "High Protein". Unknown tags are title-cased as a fallback. */
export function tagLabel(tag) {
  if (TAG_LABELS[tag]) return TAG_LABELS[tag];
  return tag
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export const categoryLabel = (category) => CATEGORY_LABELS[category] ?? category;

/** 5 -> "5 min", 65 -> "1 h 5 min", 120 -> "2 h". */
export function formatMinutes(minutes) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

/** Keeps only the keys that have a real value, for building query strings. */
export function compactParams(params) {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => {
      if (Array.isArray(value)) return value.length > 0;
      return value !== undefined && value !== null && value !== '';
    }),
  );
}
