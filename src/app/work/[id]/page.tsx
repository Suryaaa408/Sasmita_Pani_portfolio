import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { getProjectById } from "@/lib/projects";
import { frameAspectRatio } from "@/lib/projectMedia";
import ProjectBody from "@/components/ProjectBody";
import { hasProjectBodyContent } from "@/lib/projectBody";

export const dynamic = "force-dynamic";

type ProjectPageProps = {
  params: Promise<{ id: string }>;
};

function isVideoUrl(url: string) {
  return /\.(mp4|webm|mov)(\?.*)?$/i.test(url);
}

export async function generateMetadata({ params }: ProjectPageProps) {
  const { id } = await params;
  const project = await getProjectById(id);

  return {
    title: project ? `${project.title} — Sasmita Pani` : "Project — Sasmita Pani",
    description: project?.writeup,
  };
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { id } = await params;
  const project = await getProjectById(id);

  if (!project) {
    notFound();
  }

  return (
    <>
      <Navbar />
      <main className="bg-cream pt-24">
        <section className="section-shell">
          <Link
            href="/#work"
            className="inline-flex items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-maroon transition-colors hover:text-maroon-soft"
          >
            <ArrowLeft size={15} aria-hidden />
            Back to work
          </Link>

          <div className="mt-10">
            <p className="label-caps">{project.category}</p>
            <h1 className="mt-4 max-w-5xl font-display text-[clamp(2.5rem,5vw,4.75rem)] font-semibold leading-[0.98] text-ink">{project.title}</h1>
          </div>

          <div className={`mt-10 border border-maroon/12 bg-sand ${project.frame === "original" ? "" : "relative overflow-hidden"}`} style={{ aspectRatio: frameAspectRatio(project.frame, "cover") }}>
            {project.frame === "original" ? // eslint-disable-next-line @next/next/no-img-element -- Preserve the source image's intrinsic aspect ratio.
              <img src={project.image} alt={project.alt} className="block h-auto w-full" /> : <Image src={project.image} alt={project.alt} fill priority className="object-contain" style={{ objectPosition: project.cropPosition ?? "center" }} sizes="100vw" />}
          </div>

          <div className="mt-14 grid gap-12 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-16">
            <article>
              {hasProjectBodyContent(project.body) ? <ProjectBody body={project.body} /> : project.writeup ? <div className="project-prose"><p>{project.writeup}</p></div> : null}
            </article>
            <aside className="h-fit border-t border-maroon/15 pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              {project.role && <div className="mb-6"><h2 className="label-caps">Role</h2><p className="mt-2 text-sm leading-6 text-ink">{project.role}</p></div>}
              {project.duration && <div className="mb-6"><h2 className="label-caps">Duration</h2><p className="mt-2 text-sm leading-6 text-ink">{project.duration}</p></div>}
              {project.toolsUsed.length > 0 && <div className="mb-6"><h2 className="label-caps">Software</h2><ul className="mt-3 flex flex-wrap gap-2">{project.toolsUsed.map((tool) => <li key={tool} className="rounded-full border border-maroon/14 bg-beige px-3 py-1.5 text-sm font-semibold text-maroon">{tool}</li>)}</ul></div>}
              {!!project.skills?.length && <div><h2 className="label-caps">Skills</h2><ul className="mt-3 flex flex-wrap gap-2">{project.skills.map((skill) => <li key={skill} className="rounded-full border border-maroon/14 bg-beige px-3 py-1.5 text-sm font-semibold text-maroon">{skill}</li>)}</ul></div>}
            </aside>
          </div>

          <div className="mt-16 grid gap-5 md:grid-cols-2">
            {project.detailImages.map((image, index) => (
              <figure key={image} className={index === 0 ? "md:col-span-2" : ""}>
                <div className="relative overflow-hidden border border-maroon/12 bg-sand" style={{ aspectRatio: frameAspectRatio(project.detailFrame, "detail") }}>
                  {isVideoUrl(image) ? (
                    <video
                      src={image}
                      controls
                      className="h-full w-full object-contain"
                      aria-label={`${project.title} process video ${index + 1}`}
                    />
                  ) : (
                    <Image
                      src={image}
                      alt={`${project.title} process image ${index + 1}`}
                      fill
                      className="object-contain"
                      sizes={index === 0 ? "100vw" : "(max-width: 768px) 100vw, 50vw"}
                    />
                  )}
                </div>
              </figure>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
