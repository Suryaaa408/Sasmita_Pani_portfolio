import About from "@/components/About";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import Hero from "@/components/Hero";
import Navbar from "@/components/Navbar";
import Work from "@/components/Work";
import { getProjects } from "@/lib/projects";
import { getCategories } from "@/lib/categories";
import type { Project } from "@/data/content";

export default async function Home() {
  let projects: Project[] = [];
  let categories: string[] = [];
  try {
    projects = await getProjects();
  } catch (error) {
    console.error("Could not load projects for the home page", error);
  }
  try {
    categories = (await getCategories()).map((category) => category.name);
  } catch (error) {
    console.error("Could not load categories for the home page", error);
  }

  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <About />
        <Work projects={projects} categories={categories} />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
