import { beforeEach, describe, expect, it, vi } from "vitest";

import { getCaseStudy, getCaseStudySlugs } from "@/sanity/case-studies";
import { CASE_STUDY } from "@/sanity/fixtures";

import { generateMetadata, generateStaticParams, NO_CASE_STUDIES_SLUG } from "./page";

// The data layer is tested on its own; here only the metadata built from it matters
vi.mock("@/sanity/case-studies", () => ({ getCaseStudy: vi.fn(), getCaseStudySlugs: vi.fn() }));

const props = (slug: string) =>
  ({ params: Promise.resolve({ slug }) }) as Parameters<typeof generateMetadata>[0];

describe("case study generateStaticParams", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns a page for every case study", async () => {
    vi.mocked(getCaseStudySlugs).mockResolvedValue([
      { slug: "first", _updatedAt: "2026-12-01T00:00:00Z" },
      { slug: "second", _updatedAt: "2026-12-02T00:00:00Z" },
    ]);

    await expect(generateStaticParams()).resolves.toEqual([{ slug: "first" }, { slug: "second" }]);
  });

  it("never returns an empty list, which would fail the build", async () => {
    vi.mocked(getCaseStudySlugs).mockResolvedValue([]);

    await expect(generateStaticParams()).resolves.toEqual([{ slug: NO_CASE_STUDIES_SLUG }]);
  });
});

describe("case study generateMetadata", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uses the article's title and excerpt", async () => {
    vi.mocked(getCaseStudy).mockResolvedValue(CASE_STUDY);

    const metadata = await generateMetadata(props(CASE_STUDY.slug));

    expect(metadata.title).toBe(`${CASE_STUDY.title} | Zoran Krstić`);
    expect(metadata.description).toBe(CASE_STUDY.excerpt);
  });

  it("sets its own canonical, not the home page's", async () => {
    vi.mocked(getCaseStudy).mockResolvedValue(CASE_STUDY);

    const metadata = await generateMetadata(props(CASE_STUDY.slug));

    expect(metadata.alternates?.canonical).toBe(`/case-studies/${CASE_STUDY.slug}`);
  });

  it("shares the cover cropped to the link preview size", async () => {
    vi.mocked(getCaseStudy).mockResolvedValue(CASE_STUDY);

    const metadata = await generateMetadata(props(CASE_STUDY.slug));

    expect(metadata.openGraph).toMatchObject({
      type: "article",
      url: `/case-studies/${CASE_STUDY.slug}`,
      images: [
        {
          url: `${CASE_STUDY.coverImage.url}?w=1200&h=630&fit=crop&auto=format`,
          width: 1200,
          height: 630,
          alt: CASE_STUDY.coverImage.alt,
        },
      ],
    });
  });

  it("returns nothing for a slug with no article", async () => {
    vi.mocked(getCaseStudy).mockResolvedValue(null);

    await expect(generateMetadata(props("missing"))).resolves.toEqual({});
  });
});
