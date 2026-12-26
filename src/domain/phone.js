// Count digits independently of international or local formatting.
export const validPhone = (value) =>
  typeof value === 'string' &&
  value.length <= 32 &&
  /^\+?[\d() -]+$/u.test(value) &&
  /^\d{6,15}$/u.test(value.replace(/\D/gu, ''));
