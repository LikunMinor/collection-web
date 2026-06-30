import { request } from './http.js';

export function listBookmarks({
  page,
  pageSize,
  categoryIds = [],
  keyword = '',
  tags = [],
  timeRange = 'all'
} = {}) {
  const params = new URLSearchParams();
  if (page) {
    params.set('page', String(page));
  }
  if (pageSize) {
    params.set('pageSize', String(pageSize));
  }
  for (const categoryId of categoryIds) {
    params.append('categoryId', categoryId);
  }
  if (keyword) {
    params.set('keyword', keyword);
  }
  for (const tag of tags) {
    params.append('tag', tag);
  }
  if (timeRange && timeRange !== 'all') {
    params.set('timeRange', timeRange);
  }

  const query = params.toString();
  return request(`/api/bookmarks${query ? `?${query}` : ''}`);
}

export function listBookmarkTags() {
  return request('/api/bookmarks/tags');
}

export function previewBookmark(url) {
  return request('/api/bookmarks/preview', {
    method: 'POST',
    body: { url },
    timeoutMs: 90000
  });
}

export function createBookmark(payload) {
  return request('/api/bookmarks', {
    method: 'POST',
    body: typeof payload === 'string' ? { url: payload } : payload
  });
}

export function updateBookmark(bookmarkId, patch) {
  return request(`/api/bookmarks/${bookmarkId}`, {
    method: 'PATCH',
    body: patch
  });
}

export function deleteBookmark(bookmarkId) {
  return request(`/api/bookmarks/${bookmarkId}`, {
    method: 'DELETE'
  });
}

export function collectBookmark(bookmarkId) {
  return request(`/api/bookmarks/${bookmarkId}/collect`, {
    method: 'POST',
    body: {}
  });
}

export function createInputRequest(bookmarkId) {
  return request(`/api/bookmarks/${bookmarkId}/input-requests`, {
    method: 'POST',
    body: { requestType: 'bookmark_metadata' }
  });
}

export function submitInputResponse(requestId, text) {
  return request(`/api/user-input-requests/${requestId}/responses`, {
    method: 'POST',
    body: { text }
  });
}
