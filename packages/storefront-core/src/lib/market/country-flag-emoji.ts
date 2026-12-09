/** ISO 3166-1 alpha-2 → 国旗 emoji */
export function countryCodeToFlagEmoji(code: string): string {
  const upper = code.replace(/[^A-Za-z]/g, '').toUpperCase();
  if (upper.length !== 2) return '🌐';
  return String.fromCodePoint(
    ...[...upper].map((char) => 0x1f1e6 - 65 + char.charCodeAt(0)),
  );
}
