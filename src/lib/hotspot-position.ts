// CSS object-position for an image cropped by object-cover. Sanity stores the hotspot as the
// point (0–1 on each axis) that must stay visible; without one, the top of the image is kept.
export function hotspotPosition(hotspot: { x: number; y: number } | null): string {
  if (!hotspot) return "top";
  return `${hotspot.x * 100}% ${hotspot.y * 100}%`;
}
