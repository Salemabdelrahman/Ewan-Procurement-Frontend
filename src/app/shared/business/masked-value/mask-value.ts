/** Shows only the end of a secret. Spaces are removed first so an IBAN is masked evenly. */
export function maskValue(value: string, visible = 4): string {
  const compact = value.replace(/\s+/g, '');
  return compact.length <= visible
    ? '•'.repeat(compact.length)
    : '•'.repeat(compact.length - visible) + compact.slice(-visible);
}

/** Groups of four, as an IBAN is printed. */
export function groupByFour(value: string): string {
  return value.replace(/(.{4})(?=.)/g, '$1 ');
}
