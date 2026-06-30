import { request } from './http.js';

export function listCategories() {
  return request('/api/categories');
}

export function createCategory(name) {
  return request('/api/categories', {
    method: 'POST',
    body: { name }
  });
}

export function updateCategory(categoryId, patch) {
  return request(`/api/categories/${categoryId}`, {
    method: 'PATCH',
    body: patch
  });
}

export function deleteCategory(categoryId) {
  return request(`/api/categories/${categoryId}`, {
    method: 'DELETE'
  });
}
