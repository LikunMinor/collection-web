export function evaluatePasswordStrength(password) {
  const value = String(password ?? '');
  if (!value) {
    return { level: 'none', label: '', score: 0 };
  }

  let types = 0;
  if (/[a-z]/.test(value)) {
    types += 1;
  }
  if (/[A-Z]/.test(value)) {
    types += 1;
  }
  if (/\d/.test(value)) {
    types += 1;
  }
  if (/[^a-zA-Z0-9]/.test(value)) {
    types += 1;
  }

  if (value.length >= 12 && types >= 3) {
    return { level: 'high', label: '高', score: 3 };
  }

  if (value.length >= 8 && types >= 2) {
    return { level: 'medium', label: '中', score: 2 };
  }

  return { level: 'low', label: '低', score: 1 };
}

export function isPasswordStrongEnough(password) {
  return evaluatePasswordStrength(password).score >= 2;
}
