"use client";

import React, { useEffect, useId, useRef, useState } from "react";

import { PortableText } from "@portabletext/react";
import { IconBrandGithub, IconFileText, IconPlayerPlay } from "@tabler/icons-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";

import { CloseIcon } from "@/components/ui/close-icon";
import { useOutsideClick } from "@/hooks/use-outside-click";
import { filterProjects } from "@/lib/filter-projects";
import { FilterType } from "@/lib/types";
import type { Project } from "@/sanity/projects";

import ProjectCard from "./project-card";

export default function ExpandableCardDemo({
  projects,
  type,
}: {
  projects: Project[];
  type?: FilterType;
}) {
  const cards = filterProjects(projects, type);
  // The open project, or null when the modal is closed
  const [active, setActive] = useState<Project | null>(null);
  const ref = useRef<HTMLDivElement>(null!);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  // The element that had focus when the modal opened (the project card), to return focus to on close
  const openerRef = useRef<HTMLElement | null>(null);
  const id = useId();
  const isOpen = active !== null;

  // Move focus into the modal when it opens, and back to the card when it closes
  useEffect(() => {
    if (isOpen) {
      openerRef.current = document.activeElement as HTMLElement | null;
      closeButtonRef.current?.focus({ preventScroll: true });
    } else if (openerRef.current) {
      openerRef.current.focus({ preventScroll: true });
      openerRef.current = null;
    }
  }, [isOpen]);

  // Lock page scroll while the modal is open. The cleanup restores the previous value,
  // so the page is unlocked even if the list unmounts with the modal open (e.g. a client-side navigation)
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setActive(null);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useOutsideClick(ref, () => {
    if (ref.current) {
      setActive(null);
    }
  });

  return (
    <>
      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0, zIndex: 10 }}
            animate={{ opacity: 1, zIndex: 50 }}
            exit={{ opacity: 0, zIndex: 10 }}
            className="fixed inset-0 bg-background/95 h-full w-full"
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {active ? (
          <div className="fixed inset-0 flex justify-center items-start sm:items-center z-[100]">
            <motion.div
              layoutId={`card-${active._id}-${id}`}
              ref={ref}
              role="dialog"
              aria-modal="true"
              aria-labelledby={`modal-title-${id}`}
              className="relative w-full max-w-[600px] overflow-y-auto shadow-lg h-[100dvh] sm:h-fit md:max-h-[90%]  flex flex-col  bg-white sm:rounded-3xl overflow-hidden "
            >
              <motion.button
                key={`button-${active._id}-${id}`}
                ref={closeButtonRef}
                aria-label="Close project details"
                layout
                initial={{
                  opacity: 0,
                }}
                animate={{
                  opacity: 1,
                }}
                exit={{
                  opacity: 0,
                  transition: {
                    duration: 0,
                  },
                }}
                className="flex absolute top-2 right-2 z-10 items-center justify-center bg-white rounded-full h-8 w-8 shadow cursor-pointer hover:bg-zinc-200 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
                onClick={() => setActive(null)}
              >
                <CloseIcon />
              </motion.button>
              <motion.div layoutId={`image-${active._id}-${id}`}>
                <Image
                  // The real size, so the browser reserves the right height before the image loads
                  width={active.image.width}
                  height={active.image.height}
                  src={active.image.url}
                  alt={active.title}
                  className="w-full h-auto sm:rounded-tr-lg sm:rounded-tl-lg object-cover object-top"
                />
              </motion.div>

              <div className="flex flex-col h-full">
                <div className="flex justify-between items-start p-4 ">
                  <div>
                    <motion.h3
                      id={`modal-title-${id}`}
                      layoutId={`title-${active._id}-${id}`}
                      className="text-xl font-semibold text-background tracking-tight"
                    >
                      {active.title}
                    </motion.h3>
                    <motion.p
                      layoutId={`description-${active._id}-${id}`}
                      className="text-xs sm:text-sm text-zinc-500  mt-1 tracking-wide uppercase"
                    >
                      {active.description}
                    </motion.p>
                  </div>
                </div>
                <div className="pt-6 mt-2 border-t border-zinc-200  relative px-4">
                  <motion.div
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="text-zinc-700 dark:text-zinc-300 text-sm md:text-base lg:text-base leading-relaxed h-fit pb-10 flex flex-col items-start gap-4 overflow-auto [scrollbar-width:none] [-ms-overflow-style:none] [-webkit-overflow-scrolling:touch]"
                  >
                    <PortableText value={active.content} />
                  </motion.div>
                </div>
                <div className="flex  px-4 mb-5 flex-grow">
                  <motion.div
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    // Wraps on narrow screens, where three buttons don't fit in one row
                    className="flex flex-wrap mt-auto gap-2"
                  >
                    {active.ctaLink ? (
                      <motion.a
                        href={active.ctaLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center px-4 py-2 text-sm rounded-md font-bold cursor-pointer transition bg-background text-foreground hover:bg-zinc-800"
                      >
                        <IconPlayerPlay size={16} className="mr-2" />
                        Open Site
                      </motion.a>
                    ) : null}
                    {active.github ? (
                      <motion.a
                        href={active.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center px-4 py-2 text-sm rounded-md font-bold cursor-pointer bg-foreground text-background  border border-background hover:bg-zinc-200 transition"
                      >
                        <IconBrandGithub size={16} className="mr-2" />
                        GitHub
                      </motion.a>
                    ) : null}
                    {/* Only for projects with a case study. A Link, not <a>: the article is on
                        this site, so it opens in the same tab without a full page reload.
                        Next keeps this page hidden with its state while the article is shown,
                        so the modal is closed on the way out; otherwise it would reappear when
                        the visitor comes back with Back or the Home link. */}
                    {active.caseStudySlug ? (
                      <Link
                        href={`/case-studies/${active.caseStudySlug}`}
                        onClick={() => setActive(null)}
                        className="inline-flex items-center px-4 py-2 text-sm rounded-md font-bold cursor-pointer bg-foreground text-background border border-background hover:bg-zinc-200 transition"
                      >
                        <IconFileText size={16} className="mr-2" />
                        Read case study
                      </Link>
                    ) : null}
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
      <ul className=" mx-auto w-full gap-4">
        {cards.map((card) => (
          <ProjectCard key={card._id} card={card} id={id} setActive={setActive} />
        ))}
      </ul>
    </>
  );
}
