/**
 * Safely decodes a dynamic Next.js route parameter without throwing on malformed encodings.
 */
export function decodeRouteParam(rawParam: string): string {
  try {
    return decodeURIComponent(rawParam);
  } catch {
    return rawParam;
  }
}
