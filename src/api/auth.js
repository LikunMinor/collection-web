import { request } from './http.js';

export function register({ email, password, inviteCode, verificationCode }) {
  return request('/api/auth/register', {
    method: 'POST',
    body: { email, password, inviteCode, verificationCode },
    auth: false
  });
}

export function sendRegisterVerificationCode({ email }) {
  return request('/api/auth/register/send-code', {
    method: 'POST',
    body: { email },
    auth: false
  });
}

export function getRegisterHints(email) {
  const query = encodeURIComponent(String(email ?? '').trim());
  return request(`/api/auth/register/hints?email=${query}`, { auth: false });
}

export function sendPasswordResetCode({ email }) {
  return request('/api/auth/password/forgot/send-code', {
    method: 'POST',
    body: { email },
    auth: false
  });
}

export function resetPassword({ email, password, verificationCode }) {
  return request('/api/auth/password/reset', {
    method: 'POST',
    body: { email, password, verificationCode },
    auth: false
  });
}

export function changePassword({ oldPassword, newPassword }) {
  return request('/api/me/password', {
    method: 'POST',
    body: { oldPassword, newPassword }
  });
}

export function login({ email, password }) {
  return request('/api/auth/login', {
    method: 'POST',
    body: { email, password },
    auth: false
  });
}

export function logout() {
  return request('/api/auth/logout', {
    method: 'POST',
    auth: false
  });
}

export function getCurrentUser() {
  return request('/api/me');
}

export function getMyUsage() {
  return request('/api/me/usage');
}

export function updateProfile(profile) {
  return request('/api/me/profile', {
    method: 'PATCH',
    body: profile
  });
}

export function enablePublicPage(username) {
  return request('/api/me/public-page', {
    method: 'POST',
    body: { username }
  });
}

export function listInviteCodes() {
  return request('/api/admin/invite-codes');
}

export function createInviteCode(payload) {
  return request('/api/admin/invite-codes', {
    method: 'POST',
    body: payload
  });
}

export function disableInviteCode(inviteCodeId) {
  return request(`/api/admin/invite-codes/${inviteCodeId}`, {
    method: 'PATCH',
    body: { status: 'disabled' }
  });
}

export function listAdminUsers() {
  return request('/api/admin/users');
}

export function transferOwner({ email }) {
  return request('/api/admin/transfer-owner', {
    method: 'POST',
    body: { email }
  });
}
