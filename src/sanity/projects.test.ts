import { cacheTag } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { client } from "./client";
import { getProjects } from "./projects";

// Outside Next, cacheTag/cacheLife would throw, and "use cache" is just an ignored string
vi.mock("next/cache", () => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
// The real client would read env variables and go to the network
vi.mock("./client", () => ({ client: { fetch: vi.fn() } }));

// One project as the GROQ query returns it from Sanity
const PROJECT = {
  _id: "abc123",
  title: "RankinWorld",
  type: "client",
  description: "Next.js, TypeScript, Tailwind CSS",
  year: "2025",
  ctaLink: "https://rankinworld.com",
  github: "https://github.com/krsticzoran/rankinworld",
  content: [
    {
      _type: "block",
      _key: "k1",
      style: "normal",
      markDefs: [],
      children: [{ _type: "span", _key: "s1", text: "A ranking app.", marks: ["strong"] }],
    },
  ],
  image: {
    url: "https://cdn.sanity.io/images/rrt4k613/production/abc-1600x900.webp",
    width: 1600,
    height: 900,
    lqip: "data:image/jpeg;base64,AAAA",
    hotspot: { x: 0.5, y: 0.3 },
  },
};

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

  it("tags the cache so the webhook can revalidate it", async () => {
    sanityReturns([PROJECT]);

    await getProjects();

    expect(cacheTag).toHaveBeenCalledWith("project");
  });

  it("accepts a project without links and an image without hotspot or lqip", async () => {
    // GROQ sends null, not a missing key, for an empty field
    const minimal = {
      ...PROJECT,
      ctaLink: null,
      github: null,
      image: { ...PROJECT.image, lqip: null, hotspot: null },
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
