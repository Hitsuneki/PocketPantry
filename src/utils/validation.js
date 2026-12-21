const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_.-]{3,30}$/;
export function sanitizePlainText(value, maxLength = 80) {
  return Array.from(String(value ?? ''))
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 32 && code !== 127 && ch !== '<' && ch !== '>';
    })
    .join('')
    .trim()
    .slice(0, maxLength);
}

export function validateEmail(raw) {
  const value = String(raw ?? '').trim().toLowerCase();
  if (!value || value.length > 120 || !EMAIL_REGEX.test(value)) {
    return { valid: false, value, error: 'Enter a valid email address.' };
  }
  return { valid: true, value, error: '' };
}

export function validateUsername(raw) {
  const value = String(raw ?? '').trim();
  if (!USERNAME_REGEX.test(value)) {
    return {
      valid: false,
      value,
      error: 'Username must be 3–30 characters using only letters, numbers, dots, hyphens, or underscores.',
    };
  }
  return { valid: true, value, error: '' };
}

export function validateCafeName(raw) {
  const value = sanitizePlainText(raw, 60);
  if (value.length < 2) {
    return {
      valid: false,
      value,
      error: 'Café name must be 2–60 characters (without < or > symbols).',
    };
  }
  return { valid: true, value, error: '' };
}

export function validatePassword(raw, { isSignup = false } = {}) {
  const value = String(raw ?? '');
  if (value.length < 8 || value.length > 128) {
    return {
      valid: false,
      value,
      error: 'Password must be between 8 and 128 characters.',
    };
  }
  if (isSignup && (!/[a-zA-Z]/.test(value) || !/[0-9]/.test(value))) {
    return {
      valid: false,
      value,
      error: 'Password must include at least one letter and one number.',
    };
  }
  return { valid: true, value, error: '' };
}
