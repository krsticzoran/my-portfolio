import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { getCaseStudySlugs } from "@/sanity/case-studies";

const baseUrl = "https://zkrstic.dev";

// Rendered on every request, from cached data. On Vercel the sitemap as a static (prerendered)
// route was never rebuilt after a publish: it kept the build-time file whatever cache the data used
// ("use cache" with tags, { expire: 0 }, cacheLife, the fetch cache). Metadata routes are sent with
// `max-age=0, must-revalidate` (vercel/next.js#61616), so `age: 0` only meant the CDN asked the
// server again, which returned the same file. Making the route itself dynamic is cheap: the data
// still comes from getCaseStudySlugs' cache, which the webhook refreshes with the "caseStudy" tag,
// so Sanity is asked only after a publish.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Request time from here on: the route is not prerendered at build
  await connection();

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
