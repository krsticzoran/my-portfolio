import { PortableText, type PortableTextComponents } from "@portabletext/react";
import Image from "next/image";

import type { CaseStudy, CaseStudyBodyImage } from "@/sanity/case-studies";

// This site's own domain: links to it stay in the same tab
const OWN_HOST = "zkrstic.dev";

function isExternal(href: string) {
  const url = new URL(href);
  return url.protocol !== "mailto:" && url.hostname !== OWN_HOST;
}

// How each part of the Portable Text article turns into HTML. Every element the Studio allows has
// its own component here, so the article looks like the rest of the site.
const components: PortableTextComponents = {
  block: {
    normal: ({ children }) => <p className="my-5">{children}</p>,
    h2: ({ children }) => (
      <h2 className="mt-12 mb-4 text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
        {children}
      </h2>
    ),
    h3: ({ children }) => (
      <h3 className="mt-8 mb-3 text-xl sm:text-2xl font-semibold text-foreground">{children}</h3>
    ),
    // A border can't be a gradient, so the line is a pseudo-element with the same pink → violet
    // gradient as the lines of the code block at the top of the home page
    blockquote: ({ children }) => (
      <blockquote className="relative my-8 pl-6 italic text-zinc-200 before:absolute before:inset-y-0 before:left-0 before:w-1 before:rounded-full before:bg-gradient-to-b before:from-pink-500 before:to-violet-600">
        {children}
      </blockquote>
    ),
  },
  // Tailwind removes list markers by default, so they are added back here
  list: {
    bullet: ({ children }) => <ul className="my-5 list-disc space-y-2 pl-6">{children}</ul>,
    number: ({ children }) => <ol className="my-5 list-decimal space-y-2 pl-6">{children}</ol>,
  },
  marks: {
    strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
    em: ({ children }) => <em className="italic">{children}</em>,
    code: ({ children }) => (
      <code className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[0.9em] text-zinc-100">
        {children}
      </code>
    ),
    link: ({ value, children }) => {
      // The href was already checked by Zod (https, http or mailto only)
      const href: string = value?.href ?? "";
      const className = "text-violet-400 underline underline-offset-4 hover:text-violet-300";

      if (!isExternal(href)) {
        return (
          <a href={href} className={className}>
            {children}
          </a>
        );
      }
      // A new tab keeps the reader on the article; the hidden text tells screen reader users
      // that a new tab opens, and `noopener noreferrer` stops the new page from reaching this one
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
          {children} <span className="sr-only">(opens in a new tab)</span>
        </a>
      );
    },
  },
  types: {
    image: ({ value }: { value: CaseStudyBodyImage }) => (
      <figure className="my-10">
        <Image
          src={value.url}
          alt={value.alt}
          // The real size, so the browser reserves the right space before the image loads
          width={value.width}
          height={value.height}
          sizes="(max-width: 768px) 100vw, 768px"
          className="w-full h-auto rounded-lg"
        />
        {value.caption ? (
          <figcaption className="mt-3 text-center text-sm text-zinc-400">
            {value.caption}
          </figcaption>
        ) : null}
      </figure>
    ),
  },
};

export default function ArticleBody({ body }: { body: CaseStudy["body"] }) {
  return <PortableText value={body} components={components} />;
}
