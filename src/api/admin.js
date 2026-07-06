import { request } from './http.js';

export function getAdminLlmSettings() {
  return request('/api/admin/llm-settings');
}
