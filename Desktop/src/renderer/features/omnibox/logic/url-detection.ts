/**
 * Determines if input is a URL or a search query.
 * Returns the resolved URL (either the input URL or a search URL).
 */
export function resolveInput(input: string, searchEngineUrl: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';

  // Check if it looks like a URL
  if (isUrl(trimmed)) {
    // Add protocol if missing
    if (!/^https?:\/\//i.test(trimmed)) {
      return `https://${trimmed}`;
    }
    return trimmed;
  }

  // It's a search query
  return `${searchEngineUrl}${encodeURIComponent(trimmed)}`;
}

function isUrl(input: string): boolean {
  // Has a protocol
  if (/^https?:\/\//i.test(input)) return true;

  // Looks like a domain (contains dot, no spaces, valid TLD pattern)
  if (/^[^\s]+\.[a-z]{2,}(\/.*)?$/i.test(input)) return true;

  // localhost with optional port
  if (/^localhost(:\d+)?(\/.*)?$/i.test(input)) return true;

  // IP address
  if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}(:\d+)?(\/.*)?$/.test(input)) return true;

  return false;
}
