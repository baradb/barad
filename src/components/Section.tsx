import type { ReactNode } from "react";

/**
 * A section with a monospace "drafting tag" in the margin (e.g. 01 / PROJECTS)
 * and a title. The tag gives the engineering-notebook character; the number is
 * real sequence information, not decoration. The rule under the title anchors it.
 */
export function Section({
  index,
  tag,
  title,
  action,
  children,
  id,
}: {
  index: string;
  tag: string;
  title: string;
  action?: ReactNode;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className="mt-20 scroll-mt-28 first:mt-0 sm:mt-28">
      <div className="flex items-end justify-between gap-6 border-b border-rule pb-4">
        <div>
          <p className="tag mb-2">
            <span className="text-accent">{index}</span>
            <span className="mx-2 text-rule-strong">/</span>
            {tag}
          </p>
          <h2 className="text-2xl font-semibold tracking-[-0.02em] sm:text-[1.75rem]">
            {title}
          </h2>
        </div>
        {action}
      </div>
      <div className="mt-8">{children}</div>
    </section>
  );
}
