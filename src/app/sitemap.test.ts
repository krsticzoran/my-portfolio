import { beforeEach, describe, expect, it, vi } from "vitest";

import { getCaseStudySlugs } from "@/sanity/case-studies";

import sitemap from "./sitemap";

vi.mock("@/sanity/case-studies", () => ({ getCaseStudySlugs: vi.fn() }));
// connection() needs a real request; here it only has to resolve
vi.mock("next/server", () => ({ connection: vi.fn().mockResolvedValue(undefined) }));

describe("sitemap", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists the home page and every case study with its real last change", async () => {
    vi.mocked(getCaseStudySlugs).mockResolvedValue([
      { slug: "learn-plus-strapi-to-payload", _updatedAt: "2026-12-03T17:27:48Z" },
    ]);

    const entries = await sitemap();

    expect(entries.map((entry) => entry.url)).toEqual([
      "https://zkrstic.dev",
      "https://zkrstic.dev/case-studies/learn-plus-strapi-to-payload",
    ]);
    expect(entries[1].lastModified).toBe("2026-12-03T17:27:48Z");
  });

  it("gives the home page no lastModified, so it never claims a change that didn't happen", async () => {
    vi.mocked(getCaseStudySlugs).mockResolvedValue([]);

    const [home] = await sitemap();

    expect(home.lastModified).toBeUndefined();
  });

  it("lists only the home page when there are no case studies", async () => {
    vi.mocked(getCaseStudySlugs).mockResolvedValue([]);

    await expect(sitemap()).resolves.toHaveLength(1);
  });
});
