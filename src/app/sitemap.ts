import type { MetadataRoute } from "next";

import { getSitemapCaseStudies } from "@/sanity/case-studies";

const baseUrl = "https://zkrstic.dev";

// Built once and served as a static file. The case study list comes from Next's fetch cache with
// the "caseStudy" tag, so when the Sanity webhook revalidates that tag, the sitemap is rebuilt with
// the new articles (see getSitemapCaseStudies for why it isn't "use cache").
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const caseStudies = await getSitemapCaseStudies();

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
