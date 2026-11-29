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
    lqip: "data:image/jpeg;base64,AAAA",
    hotspot: { x: 0.5, y: 0.3 },
  },
};
