// One-off migration: copies the projects from src/data/projects-data.tsx into Sanity.
//
//   node --env-file=.env.local scripts/migrate-projects.mts --dry-run   (prints, writes nothing)
//   node --env-file=.env.local scripts/migrate-projects.mts             (needs SANITY_WRITE_TOKEN)
//
// Safe to re-run: it stops if any project already exists, and all documents are created in one
// transaction, so a failure leaves the dataset with no projects at all. Uploading the same image
// twice is harmless, because Sanity stores identical files as one asset.

/* eslint-disable no-console -- a CLI script: the console is its output */

import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { Fragment, type ReactElement, type ReactNode } from "react";

import { createClient } from "@sanity/client";
import sharp from "sharp";
import { runnerImport } from "vite";

const ROOT = path.resolve(import.meta.dirname, "..");
const DRY_RUN = process.argv.includes("--dry-run");

type SourceProject = {
  type: "client" | "personal";
  title: string;
  description: string;
  year: string;
  src: string | { src: string };
  ctaLink?: string;
  github?: string;
  content: () => ReactNode;
};

type Span = { _type: "span"; _key: string; text: string; marks: string[] };
type Block = {
  _type: "block";
  _key: string;
  style: "normal";
  markDefs: [];
  children: Span[];
};

// Array items in Sanity need a key that is unique within the array
const key = () => randomBytes(6).toString("hex");

// --- Loading the source data ---------------------------------------------------------------

// projects-data.tsx has JSX, the "@/" alias and image imports, which plain Node can't load.
// Vite (already here through Vitest) loads it the same way the tests do; an image import comes
// back as its path, e.g. "/src/assets/lypta.webp".
async function loadSourceProjects(): Promise<SourceProject[]> {
  const { module } = await runnerImport<{ projectsData: SourceProject[] }>(
    path.join(ROOT, "src/data/projects-data.tsx"),
    {
      configFile: false,
      root: ROOT,
      logLevel: "error",
      resolve: { alias: { "@": path.join(ROOT, "src") } },
      oxc: { jsx: { runtime: "automatic" } },
    }
  );
  return module.projectsData;
}

function imageFile(src: SourceProject["src"]): string {
  const url = typeof src === "string" ? src : src.src;
  return path.join(ROOT, url);
}

// The other images are WebP of 35–234 KB, but one is a 3 MB PNG. It is converted in memory (the
// file in the repo stays as it is) so Sanity stores and serves a light original.
// sharp comes with Next, not as our own dependency: fine for a one-off script, not for app code.
async function prepareImage(file: string): Promise<{ data: Buffer; filename: string }> {
  const data = await readFile(file);
  if (path.extname(file) !== ".png") return { data, filename: path.basename(file) };

  const webp = await sharp(data).webp({ quality: 85 }).toBuffer();
  return { data: webp, filename: `${path.basename(file, ".png")}.webp` };
}

// --- JSX → Portable Text -------------------------------------------------------------------

function isElement(node: ReactNode): node is ReactElement<{ children?: ReactNode }> {
  return typeof node === "object" && node !== null && "type" in node && "props" in node;
}

// The spans of one paragraph. Only text and <strong> are expected; anything else stops the
// migration, because silently dropping text would be worse than failing.
function toSpans(node: ReactNode, marks: string[], title: string): Span[] {
  if (node === null || node === undefined || typeof node === "boolean") return [];
  if (typeof node === "string" || typeof node === "number") {
    return [{ _type: "span", _key: key(), text: String(node), marks }];
  }
  if (Array.isArray(node)) return node.flatMap((child) => toSpans(child, marks, title));
  if (isElement(node) && node.type === "strong") {
    return toSpans(node.props.children, [...marks, "strong"], title);
  }
  throw new Error(`"${title}": unexpected element inside a paragraph: ${describe(node)}`);
}

// The source has `<strong> Next.js</strong>`: the text looks the same either way, but a bold
// space would stick to the bold word when the text is edited in the Studio. So " Next.js" (bold)
// becomes " " (plain) + "Next.js" (bold), and mergeSpans joins the space with its neighbor.
function moveEdgeSpacesOutOfMarks(span: Span): Span[] {
  if (span.marks.length === 0) return [span];
  const [, lead = "", core = "", trail = ""] = /^(\s*)(.*?)(\s*)$/s.exec(span.text) ?? [];
  return [
    { _type: "span" as const, _key: key(), text: lead, marks: [] },
    { ...span, text: core },
    { _type: "span" as const, _key: key(), text: trail, marks: [] },
  ].filter((part) => part.text !== "");
}

// `{" "}` in JSX gives separate strings, so neighbors with the same formatting are joined
function mergeSpans(spans: Span[]): Span[] {
  const merged: Span[] = [];
  for (const span of spans) {
    const previous = merged.at(-1);
    if (previous && previous.marks.join() === span.marks.join()) {
      previous.text += span.text;
    } else {
      merged.push({ ...span });
    }
  }
  return merged;
}

function toBlocks(node: ReactNode, title: string): Block[] {
  if (node === null || node === undefined || typeof node === "boolean") return [];
  if (Array.isArray(node)) return node.flatMap((child) => toBlocks(child, title));
  if (isElement(node) && node.type === Fragment) return toBlocks(node.props.children, title);
  if (isElement(node) && node.type === "p") {
    const children = mergeSpans(
      toSpans(node.props.children, [], title).flatMap(moveEdgeSpacesOutOfMarks)
    );
    if (children.length === 0) throw new Error(`"${title}": empty paragraph`);
    return [{ _type: "block", _key: key(), style: "normal", markDefs: [], children }];
  }
  throw new Error(`"${title}": expected only <p> at the top level, got ${describe(node)}`);
}

function describe(node: ReactNode): string {
  if (isElement(node)) return `<${String(node.type)}>`;
  return JSON.stringify(node);
}

// --- Order -----------------------------------------------------------------------------------

// The plugin keeps the order in `orderRank`, a LexoRank string ("0|" + base-36 value + ":").
// The Studio only fills it in for projects created there, so the migration sets it: evenly
// spaced values in the current order, leaving room to drag projects in between later.
function orderRanks(count: number): string[] {
  const max = 36 ** 6;
  const step = Math.floor(max / (count + 1));
  return Array.from(
    { length: count },
    (_, i) => `0|${((i + 1) * step).toString(36).padStart(6, "0")}:`
  );
}

// --- Main ------------------------------------------------------------------------------------

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set (run with --env-file=.env.local)`);
  return value;
}

async function main() {
  const source = await loadSourceProjects();
  const ranks = orderRanks(source.length);

  // Everything is converted and checked before anything is written
  const projects = await Promise.all(
    source.map(async (project, i) => {
      const file = imageFile(project.src);
      return {
        // Cleaned on the way in: two titles in the source end with a space
        fields: {
          title: project.title.trim(),
          type: project.type,
          description: project.description.trim(),
          year: project.year.trim(),
          ctaLink: project.ctaLink,
          github: project.github,
        },
        source: path.relative(ROOT, file),
        image: await prepareImage(file),
        content: toBlocks(project.content(), project.title),
        orderRank: ranks[i],
      };
    })
  );

  for (const { fields, source, image, content, orderRank } of projects) {
    const strong = content.flatMap((b) => b.children).filter((s) => s.marks.length).length;
    const links = [fields.ctaLink, fields.github].filter(Boolean).join(", ") || "none";
    console.log(
      `${orderRank}  ${fields.type.padEnd(8)} ${fields.year.padEnd(16)} "${fields.title}"\n` +
        `            image: ${source} → ${image.filename} (${Math.round(image.data.length / 1024)} KB), ` +
        `${content.length} paragraphs, ${strong} bold spans, links: ${links}`
    );
  }
  console.log(`\n${projects.length} projects`);

  if (DRY_RUN) {
    console.log("\nFirst paragraph of the first project, as Portable Text:");
    console.log(JSON.stringify(projects[0]?.content[0], null, 2));
    console.log("\nDry run: nothing was written.");
    return;
  }

  const client = createClient({
    projectId: requireEnv("NEXT_PUBLIC_SANITY_PROJECT_ID"),
    dataset: requireEnv("NEXT_PUBLIC_SANITY_DATASET"),
    apiVersion: "2026-11-20",
    token: requireEnv("SANITY_WRITE_TOKEN"),
    useCdn: false,
  });

  // Includes drafts, so a project started by hand in the Studio also stops the migration
  const existing = await client.fetch<number>(
    `count(*[_type == "project"])`,
    {},
    {
      perspective: "raw",
    }
  );
  if (existing > 0) {
    throw new Error(`The dataset already has ${existing} project(s); nothing was written.`);
  }

  const transaction = client.transaction();
  for (const { fields, image, content, orderRank } of projects) {
    const asset = await client.assets.upload("image", image.data, { filename: image.filename });
    console.log(`uploaded ${image.filename} → ${asset._id}`);

    // No _id: Sanity generates it. Empty optional links are left out (undefined is not sent).
    transaction.create({
      _type: "project",
      ...fields,
      image: { _type: "image", asset: { _type: "reference", _ref: asset._id } },
      content,
      orderRank,
    });
  }

  const result = await transaction.commit();
  console.log(`\nCreated ${result.results.length} projects in one transaction.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
