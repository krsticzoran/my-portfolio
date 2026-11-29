import { motion } from "motion/react";
import Image from "next/image";

import { hotspotPosition } from "@/lib/hotspot-position";
import type { Project } from "@/sanity/projects";

interface Props {
  card: Project;
  id: string;
  // eslint-disable-next-line no-unused-vars
  setActive: (card: Project) => void;
}

export default function ProjectCard({ card, id, setActive }: Props) {
  return (
    <motion.li layoutId={`card-${card._id}-${id}`} className="my-8 sm:my-6">
      {/* The whole card acts as a button: focusable with Tab, opens with Enter/Space */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => setActive(card)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault(); // Space would otherwise scroll the page
            setActive(card);
          }
        }}
        className="px-4 lg:px-6 py-2 lg:py-4 flex gap-4 lg:gap-6 items-center w-full flex-col-reverse sm:flex-row hover:bg-zinc-900/80 rounded-xl cursor-pointer transition-all duration-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-400"
      >
        <motion.div
          layoutId={`image-${card._id}-${id}`}
          className="relative w-full h-40   sm:w-36 sm:h-24  lg:min-h-32 lg:min-w-48"
        >
          <Image
            fill
            src={card.image.url}
            alt="" // the title right below already names the card
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 36vw, 48vw"
            placeholder={card.image.lqip ? "blur" : "empty"}
            blurDataURL={card.image.lqip ?? undefined}
            className="rounded-lg object-cover"
            // The card crops the image: the hotspot set in the Studio stays visible,
            // and without one the top of the screenshot does, as before
            style={{ objectPosition: hotspotPosition(card.image.hotspot) }}
            loading="lazy"
          />
        </motion.div>
        <div className="flex flex-col md:flex-row md:justify-between items-center w-full">
          <div>
            <motion.h3
              layoutId={`title-${card._id}-${id}`}
              className="text-base text-pretty sm:text-xl lg:text-2xl font-semibold text-foreground tracking-tight text-center md:text-left leading-tight"
            >
              {card.title}
            </motion.h3>
            <motion.p
              layoutId={`description-${card._id}-${id}`}
              className=" hidden sm:block text-sm lg:text-base text-zinc-500 dark:text-zinc-400 mt-1 lg:mt-2 tracking-wide text-center md:text-left"
            >
              {card.description}
            </motion.p>
            <motion.p
              layoutId={`year-${card._id}-${id}`}
              className="hidden sm:block text-sm text-zinc-400 lg:mt-1 text-center md:text-left"
            >
              {card.year}
            </motion.p>
          </div>
          {/* Visual cue only, styled as a button: the card itself is the button, and a real
              <button> inside it would be a nested interactive control */}
          <motion.span
            layoutId={`button-${card._id}-${id}`}
            aria-hidden="true"
            className="hidden md:block px-6 py-2 text-sm lg:text-base rounded-md font-semibold bg-foreground text-background hover:bg-zinc-700 transition-colors duration-300 mt-6 md:mt-0 capitalize cursor-pointer"
          >
            Explore
          </motion.span>
        </div>
      </div>
    </motion.li>
  );
}
