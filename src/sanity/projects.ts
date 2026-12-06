import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";

import { client } from "./client";
import { httpsUrl, sanityImage } from "./schemas";

// Sorted by the drag order from the Studio; `asset->` pulls the image's file data
// (stored as a separate asset document) into the same request. The case study points to its
// project, not the other way around, so `references(^._id)` asks: which case study points to this
// project? (`^` is the project being projected.) null when there is none.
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
    "height": asset->metadata.dimensions.height
  },
  "caseStudySlug": *[_type == "caseStudy" && references(^._id)][0].slug.current
}`;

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
  image: sanityImage.extend({
    // The point (0–1 on each axis) that must stay visible when the card crops the image
    hotspot: z.object({ x: z.number(), y: z.number() }).nullable(),
  }),
  // The slug of the case study about this project, for the "Read case study" button
  caseStudySlug: z.string().min(1).nullable(),
});

// Empty is an error too: a deploy without projects is worse than keeping the previous one
const projectsSchema = z.array(projectSchema).min(1);

export type Project = z.infer<typeof projectSchema>;

// No fallback on purpose, same as getSkills: a failure during a build fails the deploy, and a
// failure during revalidation keeps the last good page.
export async function getProjects(): Promise<Project[]> {
  "use cache";
  // The Sanity webhook calls revalidateTag(<_type>) after a publish. The list also reads case
  // studies (for the button), so publishing a case study must refresh it too.
  cacheTag("project", "caseStudy");
  cacheLife("max");

  const projects = await client.fetch(PROJECTS_QUERY);
  return projectsSchema.parse(projects);
}
