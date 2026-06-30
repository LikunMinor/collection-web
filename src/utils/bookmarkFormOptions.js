export const VISIBILITY_OPTIONS = [
  { value: 'private', label: '私有' },
  { value: 'public', label: '公开' }
];

export function buildCategoryOptions(categories = []) {
  return categories.map((category) => ({
    value: category.id,
    label: category.name
  }));
}
