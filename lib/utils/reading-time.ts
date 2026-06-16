function extractText(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(extractText).join(" ");
  }

  if (value && typeof value === "object") {
    return Object.values(value).map(extractText).join(" ");
  }

  return "";
}

export function calculateReadingTime(content: unknown) {
  const text = extractText(content);
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}
