/** Same policy as the existing ERP: 8 characters with upper case, lower case and a digit. */
export const PASSWORD_RULES = [
  { key: 'length', test: (password: string) => password.length >= 8 },
  { key: 'upper', test: (password: string) => /[A-Z]/.test(password) },
  { key: 'lower', test: (password: string) => /[a-z]/.test(password) },
  { key: 'digit', test: (password: string) => /\d/.test(password) },
] as const;

export function meetsPasswordPolicy(password: string): boolean {
  return PASSWORD_RULES.every((rule) => rule.test(password));
}
