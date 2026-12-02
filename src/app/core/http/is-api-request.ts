/** True only for our own API. Tokens and headers are never sent to another host. */
export function isApiRequest(url: string, baseUrl: string): boolean {
  const base = baseUrl.replace(/\/+$/, '');
  return base !== '' && (url === base || url.startsWith(`${base}/`) || url.startsWith(`${base}?`));
}
