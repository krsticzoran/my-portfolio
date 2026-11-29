import { describe, expect, it } from "vitest";

import { hotspotPosition } from "./hotspot-position";

describe("hotspotPosition", () => {
  it("keeps the top of the image when there is no hotspot", () => {
    expect(hotspotPosition(null)).toBe("top");
  });

  it("turns the hotspot point into percentages", () => {
    expect(hotspotPosition({ x: 0.5, y: 0.25 })).toBe("50% 25%");
  });

  it("handles the edges of the image", () => {
    expect(hotspotPosition({ x: 0, y: 1 })).toBe("0% 100%");
  });
});
