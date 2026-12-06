import { cacheTag } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { client } from "./client";
import { PROJECT } from "./fixtures";
import { getProjects } from "./projects";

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

describe("getProjects", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the projects from Sanity", async () => {
    sanityReturns([PROJECT]);

    await expect(getProjects()).resolves.toEqual([PROJECT]);
  });

  it("tags the cache with both document types it reads", async () => {
    sanityReturns([PROJECT]);

    await getProjects();

    // Publishing a case study must refresh the list too, or its button would not appear
    expect(cacheTag).toHaveBeenCalledWith("project", "caseStudy");
  });

  it("returns the slug of the project's case study", async () => {
    const withCaseStudy = { ...PROJECT, caseStudySlug: "learn-plus-strapi-to-payload" };
    sanityReturns([withCaseStudy]);

    await expect(getProjects()).resolves.toEqual([withCaseStudy]);
  });

  it("accepts a project without links and an image without a hotspot", async () => {
    // GROQ sends null, not a missing key, for an empty field
    const minimal = {
      ...PROJECT,
      ctaLink: null,
      github: null,
      image: { ...PROJECT.image, hotspot: null },
    };
    sanityReturns([minimal]);

    await expect(getProjects()).resolves.toEqual([minimal]);
  });

  it("rejects an empty list", async () => {
    sanityReturns([]);

    await expect(getProjects()).rejects.toThrow();
  });

  it("rejects a type the filter tabs don't know", async () => {
    sanityReturns([{ ...PROJECT, type: "other" }]);

    await expect(getProjects()).rejects.toThrow();
  });

  // Each rule is ours, not Zod's: the test fails if someone drops a `.min(1)` or makes a field optional
  it.each([
    ["title", ""],
    ["title", null],
    ["description", ""],
    ["year", ""],
  ])("rejects a project whose %s is %o", async (field, value) => {
    sanityReturns([{ ...PROJECT, [field]: value }]);

    await expect(getProjects()).rejects.toThrow();
  });

  it.each(["ctaLink", "github"])("rejects a %s that is not https", async (field) => {
    sanityReturns([{ ...PROJECT, [field]: "http://example.com" }]);

    await expect(getProjects()).rejects.toThrow();
  });

  it("rejects a project without an image", async () => {
    // The image is required in the Studio, but a document can still reach the API without it
    sanityReturns([{ ...PROJECT, image: null }]);

    await expect(getProjects()).rejects.toThrow();
  });

  it("rejects a project with empty modal text", async () => {
    sanityReturns([{ ...PROJECT, content: [] }]);

    await expect(getProjects()).rejects.toThrow();
  });
});
