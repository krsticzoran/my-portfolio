import Image from "next/image";
import { notFound } from "next/navigation";

import ArticleBody from "@/components/case-study/article-body";
import Container from "@/components/layout/container";
import { getCaseStudy, getCaseStudySlugs } from "@/sanity/case-studies";

// The articles that exist at build time get a static page each. A case study published later is
// rendered on its first visit and then kept, so it doesn't need a new deploy.
// With Cache Components this must return at least one slug: an empty list fails the build.
export async function generateStaticParams() {
  const slugs = await getCaseStudySlugs();
  return slugs.map(({ slug }) => ({ slug }));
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
