import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";

import { client } from "./client";

// Sorted by the drag order from the Studio; `asset->` pulls the image's file data
// (stored as a separate asset document) into the same request
const PROJECTS_QUERY = `*[_type == "project"] | order(orderRank) {
  _id,
  title,
  type,
  description,
  year,
  ctaLink,
  github,
  content,
  "image": image {
    hotspot,
    "url": asset->url,
    "width": asset->metadata.dimensions.width,
    "height": asset->metadata.dimensions.height,
    "lqip": asset->metadata.lqip
  }
}`;

// The Studio already accepts only https; this is the second line of defense for documents that
// arrive by import or API. It also rejects schemes like `javascript:` in an href.
const httpsUrl = z.url({ protocol: /^https$/ });

// GROQ returns null (not a missing key) for an empty field, so optional fields are nullable
const projectSchema = z.object({
  _id: z.string(),
  title: z.string().min(1),
  type: z.enum(["client", "personal"]),
  description: z.string().min(1),
  year: z.string().min(1),
  ctaLink: httpsUrl.nullable(),
  github: httpsUrl.nullable(),
  // Only the outer shape: rendering the blocks is @portabletext/react's job, and the Studio
  // already allows nothing but paragraphs and bold
  content: z.array(z.looseObject({ _type: z.string(), _key: z.string() })).min(1),
  image: z.object({
    url: httpsUrl,
    width: z.number(),
    height: z.number(),
    lqip: z.string().nullable(),
    // The point (0–1 on each axis) that must stay visible when the card crops the image
    hotspot: z.object({ x: z.number(), y: z.number() }).nullable(),
  }),
});

// Empty is an error too: a deploy without projects is worse than keeping the previous one
const projectsSchema = z.array(projectSchema).min(1);

export type Project = z.infer<typeof projectSchema>;

// No fallback on purpose, same as getSkills: a failure during a build fails the deploy, and a
// failure during revalidation keeps the last good page.
export async function getProjects(): Promise<Project[]> {
  "use cache";
  // The Sanity webhook calls revalidateTag("project") after a publish
  cacheTag("project");
  cacheLife("max");

  const projects = await client.fetch(PROJECTS_QUERY);
  return projectsSchema.parse(projects);
}
