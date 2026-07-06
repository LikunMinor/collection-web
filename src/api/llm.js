import { request } from './http.js';

export function getMyLlmSettings() {
  return request('/api/me/llm-settings');
}

export function updateMyLlmSettings(payload) {
  return request('/api/me/llm-settings', {
    method: 'PATCH',
    body: payload
  });
}
