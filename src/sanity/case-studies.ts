import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";

import { client } from "./client";
import { httpsUrl, sanityImage } from "./schemas";

// `project->` follows the reference to the project document. `body[]` keeps text blocks as they
// are (`...`) and gives inline images their file data from `asset->`, so the whole article
// arrives in one request.
const CASE_STUDY_QUERY = `*[_type == "caseStudy" && slug.current == $slug][0] {
  _id,
  _updatedAt,
  title,
  "slug": slug.current,
  excerpt,
  publishedAt,
  "coverImage": coverImage {
    alt,
    "url": asset->url,
    "width": asset->metadata.dimensions.width,
    "height": asset->metadata.dimensions.height
  },
  "project": project-> { _id, title, ctaLink, github },
  body[] {
    ...,
    _type == "image" => {
      _type,
      _key,
      alt,
      caption,
      "url": asset->url,
      "width": asset->metadata.dimensions.width,
      "height": asset->metadata.dimensions.height
    }
  }
}`;

const CASE_STUDY_SLUGS_QUERY = `*[_type == "caseStudy" && defined(slug.current)] {
  "slug": slug.current,
  _updatedAt
}`;

// The Studio allows exactly these schemes for links in the article. Checked again here because
// the href ends up in an <a>: a `javascript:` link would run code when clicked.
const articleHref = z.string().refine((value) => {
  try {
    return ["https:", "http:", "mailto:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}, "Link must use https, http or mailto");

const textBlock = z.looseObject({
  _type: z.literal("block"),
  _key: z.string(),
  // Only the links are checked closely; rendering the text is @portabletext/react's job
  markDefs: z
    .array(z.looseObject({ _key: z.string(), _type: z.string(), href: articleHref.optional() }))
    .optional(),
});

const imageBlock = sanityImage.extend({
  _type: z.literal("image"),
  _key: z.string(),
  alt: z.string().min(1),
  // null from GROQ, or missing when `...` copies a block that never had a caption
  caption: z.string().nullish(),
});

const caseStudySchema = z.object({
  _id: z.string(),
  _updatedAt: z.string(),
  title: z.string().min(1),
  slug: z.string().min(1),
  excerpt: z.string().min(1),
  publishedAt: z.string(),
  coverImage: sanityImage.extend({ alt: z.string().min(1) }),
  project: z.object({
    _id: z.string(),
    title: z.string().min(1),
    ctaLink: httpsUrl.nullable(),
    github: httpsUrl.nullable(),
  }),
  // A block type the site doesn't know is an error, so a new type added in the Studio can't be
  // silently dropped from the article
  body: z.array(z.discriminatedUnion("_type", [textBlock, imageBlock])).min(1),
});

const caseStudySlugsSchema = z.array(z.object({ slug: z.string().min(1), _updatedAt: z.string() }));

export type CaseStudy = z.infer<typeof caseStudySchema>;
export type CaseStudyBodyImage = z.infer<typeof imageBlock>;

// One article by its slug, or null when no case study has that slug (the page then shows 404).
// No fallback otherwise, same as getProjects.
export async function getCaseStudy(slug: string): Promise<CaseStudy | null> {
  "use cache";
  // The article also shows its project's title and links, so publishing the project must
  // refresh it too. The webhook sends the published document's _type as the tag.
  cacheTag("caseStudy", "project");
  cacheLife("max");

  const caseStudy = await client.fetch(CASE_STUDY_QUERY, { slug });
  return caseStudySchema.nullable().parse(caseStudy);
}

// Every published slug: for generateStaticParams and the sitemap
export async function getCaseStudySlugs(): Promise<{ slug: string; _updatedAt: string }[]> {
  "use cache";
  cacheTag("caseStudy");
  // "hours", not "max": on Vercel the sitemap kept rebuilding with the slugs from build time and
  // ignored revalidateTag("caseStudy") (not reproducible locally; under investigation). With an
  // hour at most, the sitemap fixes itself even when the webhook revalidation doesn't reach it.
  cacheLife("hours");

  const slugs = await client.fetch(CASE_STUDY_SLUGS_QUERY);
  return caseStudySlugsSchema.parse(slugs);
}
