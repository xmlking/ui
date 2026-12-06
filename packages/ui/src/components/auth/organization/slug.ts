/**
 * A URL slug from any text: lowercase ASCII letters, digits and single dashes, without accents,
 * like "Café Ünited, Inc." → "cafe-united-inc".
 */
export function sanitizeSlug(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/, "");
}

export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
