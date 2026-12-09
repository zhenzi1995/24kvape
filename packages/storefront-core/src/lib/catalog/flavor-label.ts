function toTitleCase(segment: string): string {
  return segment
    .trim()
    .toLowerCase()
    .replace(/\b[\w']+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1));
}

function splitFlavorParts(raw: string): string[] {
  return raw
    .split(/[/|,]+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

/** 完整格式化（所有段落，不截断） */
export function formatFlavorLabelFull(raw: string | null | undefined): string {
  const cleaned = (raw ?? '').trim();
  if (!cleaned) return '';
  const parts = splitFlavorParts(cleaned);
  if (parts.length === 0) return '';
  if (parts.length === 1) return toTitleCase(parts[0]!);
  return parts.map(toTitleCase).join(' · ');
}
