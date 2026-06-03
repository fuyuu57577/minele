export const FORMAT_KEY = 'copyFormat';
export const PLACEHOLDER = '{{copied content}}';
export const DEFAULT_FORMAT = PLACEHOLDER;

export async function applyFormat(html: string): Promise<string> {
  const res = await browser.storage.local.get(FORMAT_KEY);
  const fmt = (res[FORMAT_KEY] as string | undefined) ?? DEFAULT_FORMAT;
  return fmt.includes(PLACEHOLDER) ? fmt.replace(PLACEHOLDER, html) : html;
}
