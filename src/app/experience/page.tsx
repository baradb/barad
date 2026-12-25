import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FadeIn } from "@/components/FadeIn";
import { Icon } from "@/components/Icon";
import { MediaRow } from "@/components/Media";
import { Tether } from "@/components/Tether";
import { work } from "@/data/experience";
import { current } from "@/data/projects";

export const metadata: Metadata = {
  title: "Experience",
};

export default function ExperiencePage() {
  return (
    <div>
      <FadeIn>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <p className="tag mb-3">04 / Where I&apos;ve worked</p>
            <h1 className="text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
              Experience
            </h1>
          </div>
          <Link
            href="/resume"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-rule px-3.5 text-sm font-medium text-foreground transition-colors hover:border-rule-strong hover:bg-surface-2"
          >
            <Icon name="file-text" />
            View resume
          </Link>
        </div>
      </FadeIn>

      <Tether>
        {work.map((entry, i) => {
          const now = entry.period.endsWith("Present");
          const photos = entry.org.includes("WUTT") ? current[0].media : undefined;
          return (
            <li key={`${entry.org}-${entry.period}`} data-stop className="relative">
              <FadeIn delay={80 + Math.min(i, 5) * 60}>
                <article className="frame p-5 sm:p-6">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                    {/* a white plate in both themes, so each logo keeps its own colours */}
                    <div className="flex h-24 w-44 shrink-0 items-center justify-center rounded-[3px] bg-white p-3">
                      <Image
                        src={entry.logo.src}
                        alt={`${entry.org} logo`}
                        width={entry.logo.width}
                        height={entry.logo.height}
                        className="max-h-full w-auto max-w-full object-contain"
                      />
                    </div>
                    <div>
                      <p className="mono flex items-center gap-2 text-xs text-faint">
                        {now && <span aria-hidden="true" className="h-2 w-2 bg-accent" />}
                        {entry.period}
                      </p>
                      <h2 className="mt-1 text-2xl font-semibold tracking-[-0.02em]">{entry.title}</h2>
                      <p className="mt-1 text-sm leading-6 text-muted">
                        {entry.org} · {entry.location}
                      </p>
                    </div>
                  </div>

                  {photos && (
                    <div className="mt-6">
                      <MediaRow items={photos} height={260} />
                    </div>
                  )}
                  {entry.summary && <p className="mt-5 text-base leading-7">{entry.summary}</p>}

                  {entry.highlights && (
                    <ul className="mt-6 grid gap-px overflow-hidden rounded-[3px] border border-rule bg-rule sm:grid-cols-2">
                      {entry.highlights.map((h) => (
                        <li
                          key={h}
                          className="bg-surface p-4 text-sm leading-6 text-muted transition-colors last:odd:sm:col-span-2 hover:bg-surface-2 hover:text-foreground"
                        >
                          {h}
                        </li>
                      ))}
                    </ul>
                  )}

                  <ul aria-label="Tools" className="mt-4 flex flex-wrap gap-2">
                    {entry.tools.map((t) => (
                      <li key={t} className="mono rounded-[3px] border border-rule-strong px-2 py-1 text-xs">
                        {t}
                      </li>
                    ))}
                  </ul>
                </article>
              </FadeIn>
            </li>
          );
        })}
      </Tether>
    </div>
  );
}
