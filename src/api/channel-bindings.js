import { request } from './http.js';

export function getWecomKfBindingStatus() {
  return request('/api/me/channel-bindings/wecom-kf');
}

export function createWecomKfBindingCode() {
  return request('/api/me/channel-bindings/wecom-kf/binding-code', {
    method: 'POST',
    body: {}
  });
}

export function deleteWecomKfBinding() {
  return request('/api/me/channel-bindings/wecom-kf', {
    method: 'DELETE'
  });
}
