/** Only paths inside this application, so a crafted link cannot redirect to another site. */
export function safeReturnUrl(value: string | null | undefined): string {
  return value && /^\/(?![/\\])/.test(value) ? value : '/';
}
