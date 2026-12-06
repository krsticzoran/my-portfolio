import type { CaseStudy } from "./case-studies";
import type { Project } from "./projects";

// One project as the GROQ query returns it from Sanity. Shared by the tests, so the data layer and
// the components are checked against the same example instead of two copies that drift apart.
export const PROJECT: Project = {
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
    hotspot: { x: 0.5, y: 0.3 },
  },
  caseStudySlug: null,
};

// One case study as the GROQ query returns it: a heading, a paragraph with a link, and an image
export const CASE_STUDY: CaseStudy = {
  _id: "cs1",
  _updatedAt: "2026-12-03T17:30:00Z",
  title: "Keeping an NGO website free to run",
  slug: "learn-plus-strapi-to-payload",
  excerpt: "When the free plan ended, I moved the site to Payload with no downtime.",
  publishedAt: "2026-12-03T17:00:00.000Z",
  coverImage: {
    url: "https://cdn.sanity.io/images/rrt4k613/production/cover-2000x1092.webp",
    width: 2000,
    height: 1092,
    alt: "Home page of the Learn Plus website",
  },
  project: {
    _id: "abc123",
    title: "Learn Plus",
    ctaLink: "https://learn-plus.org",
    github: null,
  },
  body: [
    {
      _type: "block",
      _key: "b1",
      style: "h2",
      markDefs: [],
      children: [{ _type: "span", _key: "s1", text: "The client", marks: [] }],
    },
    {
      _type: "block",
      _key: "b2",
      style: "normal",
      markDefs: [{ _type: "link", _key: "l1", href: "https://learn-plus.org" }],
      children: [{ _type: "span", _key: "s2", text: "Learn Plus", marks: ["l1"] }],
    },
    {
      _type: "image",
      _key: "i1",
      url: "https://cdn.sanity.io/images/rrt4k613/production/admin-2000x839.webp",
      width: 2000,
      height: 839,
      alt: "List of Erasmus+ projects in the Payload admin panel",
      caption: "The client adds projects without a developer.",
    },
  ],
};
