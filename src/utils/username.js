const RESERVED_USERNAMES = new Set([
  'users',
  'app',
  'api',
  'admin',
  'privacy',
  'terms',
  'login',
  'register'
]);

export function normalizeUsername(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function validateUsername(value) {
  const username = normalizeUsername(value);
  if (!username || username.length < 3 || username.length > 20) {
    return null;
  }
  if (RESERVED_USERNAMES.has(username)) {
    return null;
  }
  return username;
}

export function getUsernameValidationMessage(value) {
  const raw = String(value ?? '').trim();
  if (!raw) {
    return '请输入公开页用户名';
  }

  const username = normalizeUsername(raw);
  if (!username) {
    return '用户名只能包含小写字母、数字、下划线和连字符';
  }
  if (username.length < 3) {
    return '用户名至少 3 个字符';
  }
  if (username.length > 20) {
    return '用户名最多 20 个字符';
  }
  if (RESERVED_USERNAMES.has(username)) {
    return '该用户名不可用，请换一个';
  }
  return '';
}
