import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";

import { getCaseStudySlugs } from "@/sanity/case-studies";

const baseUrl = "https://zkrstic.dev";

// Built once and served as a static file. getCaseStudySlugs is cached with the "caseStudy" tag, so
// when the Sanity webhook revalidates that tag, the sitemap is rebuilt with the new articles.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // The whole sitemap is cached and tagged too, not only the slugs it reads. On Vercel the sitemap
  // kept rebuilding with build-time slugs after revalidateTag("caseStudy"); this tests whether a
  // cache entry for the route's own result is invalidated where the nested one wasn't.
  "use cache";
  cacheTag("caseStudy");
  cacheLife("hours");

  const caseStudies = await getCaseStudySlugs();

  return [
    // No lastModified: new Date() would claim a change on every regeneration, and Google ignores
    // lastmod values that aren't accurate
    {
      url: baseUrl,
      changeFrequency: "monthly",
      priority: 1.0,
    },
    // Sanity's _updatedAt is the real time of the article's last change
    ...caseStudies.map(({ slug, _updatedAt }) => ({
      url: `${baseUrl}/case-studies/${slug}`,
      lastModified: _updatedAt,
      changeFrequency: "yearly" as const,
      priority: 0.8,
    })),
  ];
}
