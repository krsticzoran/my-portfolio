import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";

import ArticleBody from "@/components/case-study/article-body";
import Container from "@/components/layout/container";
import { getCaseStudy, getCaseStudySlugs } from "@/sanity/case-studies";

// The articles that exist at build time get a static page each. A case study published later is
// rendered on its first visit and then kept, so it doesn't need a new deploy.
// With Cache Components this must return at least one slug: an empty list fails the build, and with
// it every deploy. So with no case studies it returns a slug that has no article: its page is the
// 404 page, and nothing links to it.
export const NO_CASE_STUDIES_SLUG = "no-case-studies-yet";

export async function generateStaticParams() {
  const slugs = await getCaseStudySlugs();
  if (slugs.length === 0) return [{ slug: NO_CASE_STUDIES_SLUG }];
  return slugs.map(({ slug }) => ({ slug }));
}

// The size link previews (LinkedIn, Slack, Upwork) expect. Sanity's image CDN crops the cover to it.
const OG_WIDTH = 1200;
const OG_HEIGHT = 630;

export async function generateMetadata({
  params,
}: PageProps<"/case-studies/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  // The same cached call as the page, so Sanity is asked only once
  const caseStudy = await getCaseStudy(slug);
  // The page shows the 404 page for this slug, which brings its own metadata
  if (!caseStudy) return {};

  const { title, excerpt, coverImage, publishedAt, _updatedAt } = caseStudy;
  const path = `/case-studies/${slug}`;
  const image = {
    url: `${coverImage.url}?w=${OG_WIDTH}&h=${OG_HEIGHT}&fit=crop&auto=format`,
    width: OG_WIDTH,
    height: OG_HEIGHT,
    alt: coverImage.alt,
  };

  // Nested metadata replaces whole objects from the root layout instead of merging them, so
  // canonical, openGraph and twitter are set in full here. Without its own canonical, the page
  // would inherit the home page's "/" and tell Google it is a copy of the home page.
  return {
    title: `${title} | Zoran Krstić`,
    description: excerpt,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      title,
      description: excerpt,
      url: path,
      siteName: "Zoran Krstić Portfolio",
      locale: "en_US",
      publishedTime: publishedAt,
      modifiedTime: _updatedAt,
      authors: ["Zoran Krstić"],
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: excerpt,
      images: [image.url],
    },
  };
}

// Fixed language and time zone, so the date is the same on the build server and on Vercel
const dateFormat = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

export default async function CaseStudyPage({ params }: PageProps<"/case-studies/[slug]">) {
  const { slug } = await params;
  const caseStudy = await getCaseStudy(slug);
  // Unknown slug: the 404 page, with a 404 status for search engines
  if (!caseStudy) notFound();

  const { title, publishedAt, coverImage, project, body } = caseStudy;

  return (
    <Container as="main" className="mt-12 lg:mt-20 mb-24">
      <article className="mx-auto max-w-3xl">
        <header>
          <p className="text-sm text-zinc-400">
            Case study · {project.title} ·{" "}
            <time dateTime={publishedAt}>{dateFormat.format(new Date(publishedAt))}</time>
          </p>
          <h1 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-foreground text-pretty">
            {title}
          </h1>
        </header>

        <Image
          src={coverImage.url}
          alt={coverImage.alt}
          width={coverImage.width}
          height={coverImage.height}
          sizes="(max-width: 768px) 100vw, 768px"
          // The largest element above the fold, so it is loaded right away
          preload
          className="mt-8 w-full h-auto rounded-xl"
        />

        <div className="mt-10 text-base sm:text-lg text-zinc-300 leading-relaxed">
          <ArticleBody body={body} />
        </div>
      </article>
    </Container>
  );
}
