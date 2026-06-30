export function resolveCategoryId(categories, suggestedCategory) {
  const defaultCategory = categories.find((category) => category.isDefault) ?? categories[0];
  if (!suggestedCategory?.trim()) {
    return defaultCategory?.id ?? '';
  }

  const normalized = suggestedCategory.trim().toLowerCase();
  const matched = categories.find(
    (category) => category.name.trim().toLowerCase() === normalized
  );
  return matched?.id ?? defaultCategory?.id ?? '';
}
