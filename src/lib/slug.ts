// Whether a URL segment has the shape of a slug that Sanity's "Generate" makes: lowercase letters
// and digits, with single dashes between them, up to 96 characters (the slug's maxLength in the
// Studio). It only checks the shape, not whether a document with that slug exists.
export function isSlug(value: string): boolean {
  return value.length <= 96 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value);
}
