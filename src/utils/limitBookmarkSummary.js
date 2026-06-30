export const BOOKMARK_SUMMARY_MAX_LENGTH = 300;

function truncateAtSentenceBoundary(text, maxLength) {
  const sliced = [...text].slice(0, maxLength).join('');
  const lastSentenceEnd = Math.max(
    sliced.lastIndexOf('。'),
    sliced.lastIndexOf('！'),
    sliced.lastIndexOf('？')
  );

  if (lastSentenceEnd >= Math.floor(maxLength * 0.35)) {
    return sliced.slice(0, lastSentenceEnd + 1);
  }

  return `${sliced.slice(0, maxLength - 1)}…`;
}

export function limitBookmarkSummary(text) {
  const normalized = String(text ?? '').trim();
  if (!normalized) {
    return '';
  }

  if ([...normalized].length <= BOOKMARK_SUMMARY_MAX_LENGTH) {
    return normalized;
  }

  return truncateAtSentenceBoundary(normalized, BOOKMARK_SUMMARY_MAX_LENGTH);
}
