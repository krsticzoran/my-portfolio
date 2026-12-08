import { cacheTag } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getCaseStudy, getCaseStudySlugs, getSitemapCaseStudies } from "./case-studies";
import { client } from "./client";
import { CASE_STUDY } from "./fixtures";

// Outside Next, cacheTag/cacheLife would throw, and "use cache" is just an ignored string
vi.mock("next/cache", () => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
// The real client would read env variables and go to the network
vi.mock("./client", () => ({ client: { fetch: vi.fn() } }));

// Makes the mocked client.fetch answer with `response`. client.fetch has several overloads and
// TypeScript checks the mock against the wrong one, so the value is cast; the tests feed it bad
// data on purpose anyway.
function sanityReturns(response: unknown) {
  vi.mocked(client.fetch).mockResolvedValue(response as never);
}

// The fixture with one change to the paragraph's link
function withLink(href: string) {
  const [heading, paragraph, image] = CASE_STUDY.body;
  return {
    ...CASE_STUDY,
    body: [heading, { ...paragraph, markDefs: [{ _type: "link", _key: "l1", href }] }, image],
  };
}

describe("getCaseStudy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the case study from Sanity", async () => {
    sanityReturns(CASE_STUDY);

    await expect(getCaseStudy("learn-plus-strapi-to-payload")).resolves.toEqual(CASE_STUDY);
  });

  it("asks Sanity for the slug as a parameter", async () => {
    sanityReturns(CASE_STUDY);

    await getCaseStudy("learn-plus-strapi-to-payload");

    expect(client.fetch).toHaveBeenCalledWith(expect.any(String), {
      slug: "learn-plus-strapi-to-payload",
    });
  });

  it("returns null for a slug no case study has", async () => {
    // GROQ's [0] on an empty result is null
    sanityReturns(null);

    await expect(getCaseStudy("missing")).resolves.toBeNull();
  });

  it("tags the cache with both document types it reads", async () => {
    sanityReturns(CASE_STUDY);

    await getCaseStudy("learn-plus-strapi-to-payload");

    // It shows the project's title and links too, so a project publish must refresh it
    expect(cacheTag).toHaveBeenCalledWith("caseStudy", "project");
  });

  it.each(["https://example.com", "http://example.com", "mailto:hi@example.com"])(
    "accepts a %s link",
    async (href) => {
      sanityReturns(withLink(href));

      await expect(getCaseStudy("x")).resolves.not.toBeNull();
    }
  );

  it.each(["javascript:alert(1)", "data:text/html,hi", "not a url"])(
    "rejects a %s link",
    async (href) => {
      sanityReturns(withLink(href));

      await expect(getCaseStudy("x")).rejects.toThrow();
    }
  );

  it("rejects an image without alt text", async () => {
    const [heading, paragraph, image] = CASE_STUDY.body;
    sanityReturns({ ...CASE_STUDY, body: [heading, paragraph, { ...image, alt: "" }] });

    await expect(getCaseStudy("x")).rejects.toThrow();
  });

  it("accepts an image without a caption", async () => {
    // `...` in the query leaves the key out when the block never had a caption
    const [heading, paragraph, image] = CASE_STUDY.body;
    const withoutCaption: Record<string, unknown> = { ...image };
    delete withoutCaption.caption;
    sanityReturns({ ...CASE_STUDY, body: [heading, paragraph, withoutCaption] });

    await expect(getCaseStudy("x")).resolves.not.toBeNull();
  });

  it("rejects a block type the site doesn't know", async () => {
    sanityReturns({ ...CASE_STUDY, body: [...CASE_STUDY.body, { _type: "video", _key: "v1" }] });

    await expect(getCaseStudy("x")).rejects.toThrow();
  });

  it("rejects an empty body", async () => {
    sanityReturns({ ...CASE_STUDY, body: [] });

    await expect(getCaseStudy("x")).rejects.toThrow();
  });
});

describe("getCaseStudySlugs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns every slug with its last update", async () => {
    const slugs = [{ slug: "learn-plus-strapi-to-payload", _updatedAt: "2026-12-03T17:30:00Z" }];
    sanityReturns(slugs);

    await expect(getCaseStudySlugs()).resolves.toEqual(slugs);
    expect(cacheTag).toHaveBeenCalledWith("caseStudy");
  });

  it("returns an empty list when there are no case studies", async () => {
    // Not an error, unlike projects: the site works without any case study
    sanityReturns([]);

    await expect(getCaseStudySlugs()).resolves.toEqual([]);
  });
});

describe("getSitemapCaseStudies", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns every slug with its last update", async () => {
    const slugs = [{ slug: "learn-plus-strapi-to-payload", _updatedAt: "2026-12-07T12:17:58Z" }];
    sanityReturns(slugs);

    await expect(getSitemapCaseStudies()).resolves.toEqual(slugs);
  });

  it("caches through Next's fetch cache with the tag the webhook revalidates", async () => {
    sanityReturns([]);

    await getSitemapCaseStudies();

    // Not "use cache": on Vercel that kept the sitemap on build-time data (see the function)
    expect(client.fetch).toHaveBeenCalledWith(
      expect.any(String),
      {},
      {
        cache: "force-cache",
        next: { tags: ["caseStudy"], revalidate: 3600 },
      }
    );
    expect(cacheTag).not.toHaveBeenCalled();
  });
});
