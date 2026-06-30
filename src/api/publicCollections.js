import { request } from './http.js';

export function getPublicCollection(identifier) {
  return request(`/api/public/collections/${encodeURIComponent(identifier)}`, {
    auth: false
  });
}

export function checkUsernameAvailability(username) {
  return request(`/api/public/usernames/${encodeURIComponent(username)}/availability`, {
    auth: false
  });
}
