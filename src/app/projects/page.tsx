import type { Metadata } from "next";
import { FadeIn } from "@/components/FadeIn";
import { Icon } from "@/components/Icon";
import { MediaRow, PhotoSlot } from "@/components/Media";
import { current, projects, type Project } from "@/data/projects";

export const metadata: Metadata = {
  title: "Projects",
};

function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="themed overflow-hidden rounded-2xl border border-rule bg-surface">
      {project.media && project.media.length > 0 ? (
        <div className="border-b border-rule p-4 sm:p-5">
          <MediaRow items={project.media} />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 p-4 sm:p-5">
          <PhotoSlot />
          <PhotoSlot />
        </div>
      )}

      <div className="p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-6">
          <h3 className="text-lg font-medium">{project.name}</h3>
          <span className="mono shrink-0 text-xs text-faint">{project.period}</span>
        </div>
        <p className="mt-2 max-w-[60ch] text-base leading-7 text-muted">
          {project.description}
        </p>
        {project.tools && project.tools.length > 0 && (
          <p className="tag mt-4">{project.tools.join("  ·  ")}</p>
        )}
        {project.highlights && project.highlights.length > 0 && (
          <ul className="mt-4 max-w-[60ch] list-disc space-y-1 pl-5 text-sm leading-6 text-muted marker:text-accent">
            {project.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        )}
        {project.href && (
          <a
            href={project.href}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-accent underline-offset-4 hover:underline"
          >
            View project
            <Icon name="arrow-up-right" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        )}
      </div>
    </article>
  );
}

export default function ProjectsPage() {
  return (
    <div>
      <FadeIn>
        <p className="tag mb-3">02 / Selected builds</p>
        <h1 className="text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">Projects</h1>
      </FadeIn>

      {current.length > 0 && (
        <section className="mt-12">
          <FadeIn delay={60}>
            <p className="tag border-b border-rule pb-3">Currently working on</p>
          </FadeIn>
          <div className="mt-6 space-y-6">
            {current.map((p, i) => (
              <FadeIn key={p.name} delay={100 + Math.min(i, 5) * 60}>
                <ProjectCard project={p} />
              </FadeIn>
            ))}
          </div>
        </section>
      )}

      <section className="mt-14">
        <FadeIn delay={120}>
          <p className="tag border-b border-rule pb-3">Finished</p>
        </FadeIn>
        <div className="mt-6 space-y-6">
          {projects.map((p, i) => (
            <FadeIn key={p.name} delay={160 + Math.min(i, 5) * 60}>
              <ProjectCard project={p} />
            </FadeIn>
          ))}
        </div>
      </section>
    </div>
  );
}
