"use client";

import { useState } from "react";

import type { FilterType } from "@/lib/types";
import type { Project } from "@/sanity/projects";

import ExpandableCardDemo from "./expandable-card-demo";
import ToggleBtn from "./toggle-btn";

// The interactive part of the projects section: the filter tabs and the cards with their modal
export default function ProjectList({ projects }: { projects: Project[] }) {
  const [filter, setFilter] = useState<FilterType>("client");
  return (
    <>
      <ToggleBtn onFilterChange={setFilter} />
      <ExpandableCardDemo projects={projects} type={filter} />
    </>
  );
}
