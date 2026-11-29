import { getProjects } from "@/sanity/projects";

import Container from "../layout/container";
import ProjectList from "../ui/project-list";

// Server component: fetches the projects (cached, see getProjects) and hands them to the
// interactive list as plain data
export default async function Projects() {
  const projects = await getProjects();
  return (
    <Container
      as="section"
      id="projects"
      className="mt-24 md:mt-28 lg:mt-32 2xl:mt-36 scroll-mt-30 lg:scroll-mt-40"
    >
      <ProjectList projects={projects} />
    </Container>
  );
}
