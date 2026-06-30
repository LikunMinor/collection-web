export function cleanBookmarkTags(tags) {
  return [
    ...new Set(
      (tags ?? [])
        .map((tag) => String(tag ?? '').trim())
        .filter(Boolean)
        .slice(0, 12)
    )
  ].sort((left, right) => left.localeCompare(right, 'zh-CN'));
}
