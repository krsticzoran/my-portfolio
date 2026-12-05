// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import type { CaseStudy } from "@/sanity/case-studies";

import ArticleBody from "./article-body";

// A paragraph with one link, in the shape Portable Text stores it
function paragraphWithLink(href: string, text: string): CaseStudy["body"][number] {
  return {
    _type: "block",
    _key: "p1",
    style: "normal",
    markDefs: [{ _type: "link", _key: "l1", href }],
    children: [{ _type: "span", _key: "s1", text, marks: ["l1"] }],
  };
}

describe("ArticleBody", () => {
  afterEach(cleanup);

  it("renders headings with the right level", () => {
    render(
      <ArticleBody
        body={[
          {
            _type: "block",
            _key: "h",
            style: "h2",
            markDefs: [],
            children: [{ _type: "span", _key: "s", text: "The client", marks: [] }],
          },
        ]}
      />
    );

    expect(screen.getByRole("heading", { level: 2, name: "The client" })).toBeTruthy();
  });

  it("opens an external link in a new tab, safely, and says so to screen readers", () => {
    render(<ArticleBody body={[paragraphWithLink("https://learn-plus.org", "Learn Plus")]} />);

    const link = screen.getByRole("link", { name: "Learn Plus (opens in a new tab)" });
    expect(link.getAttribute("href")).toBe("https://learn-plus.org");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("keeps a link to this site in the same tab", () => {
    render(<ArticleBody body={[paragraphWithLink("https://zkrstic.dev/#projects", "projects")]} />);

    const link = screen.getByRole("link", { name: "projects" });
    expect(link.getAttribute("target")).toBeNull();
  });

  it("keeps a mailto link in the same tab", () => {
    render(<ArticleBody body={[paragraphWithLink("mailto:hi@example.com", "email me")]} />);

    const link = screen.getByRole("link", { name: "email me" });
    expect(link.getAttribute("target")).toBeNull();
  });

  it("renders an inline image with its alt text and caption", () => {
    render(
      <ArticleBody
        body={[
          {
            _type: "image",
            _key: "i1",
            url: "https://cdn.sanity.io/images/rrt4k613/production/admin-2000x839.webp",
            width: 2000,
            height: 839,
            alt: "List of Erasmus+ projects",
            caption: "The client adds projects alone.",
          },
        ]}
      />
    );

    expect(screen.getByRole("img", { name: "List of Erasmus+ projects" })).toBeTruthy();
    expect(screen.getByText("The client adds projects alone.").tagName).toBe("FIGCAPTION");
  });

  it("leaves out the caption when there is none", () => {
    const { container } = render(
      <ArticleBody
        body={[
          {
            _type: "image",
            _key: "i1",
            url: "https://cdn.sanity.io/images/rrt4k613/production/admin-2000x839.webp",
            width: 2000,
            height: 839,
            alt: "List of Erasmus+ projects",
            caption: null,
          },
        ]}
      />
    );

    expect(container.querySelector("figcaption")).toBeNull();
  });
});
