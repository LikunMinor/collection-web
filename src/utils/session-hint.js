const SESSION_COOKIE_NAME = 'minor_session';

function readCookie(name) {
  const pattern = new RegExp(`(?:^|; )${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}=([^;]*)`);
  const match = document.cookie.match(pattern);
  return match ? decodeURIComponent(match[1]) : null;
}

export function hasSessionHint() {
  return !!readCookie(SESSION_COOKIE_NAME);
}

// 后端通过 Set-Cookie 管理 minor_session，前端无需手动写/删
export function setSessionHint() {}
export function clearSessionHint() {}
