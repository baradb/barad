import type { Metadata } from "next";
import Link from "next/link";
import { FadeIn } from "@/components/FadeIn";
import { Icon } from "@/components/Icon";
import { work } from "@/data/experience";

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

      <ol className="mt-10 border-t border-rule">
        {work.map((entry, i) => (
          <li key={`${entry.org}-${entry.period}`} className="border-b border-rule">
            <FadeIn delay={80 + Math.min(i, 5) * 60}>
              <div className="grid gap-x-8 gap-y-3 py-8 sm:grid-cols-[11rem_1fr]">
                <p className="mono pt-1 text-xs text-faint">{entry.period}</p>
                <div>
                  <h2 className="text-lg font-medium">{entry.title}</h2>
                  <p className="text-base text-muted">
                    {entry.org} · {entry.location}
                  </p>
                  {entry.summary && (
                    <p className="mt-3 max-w-[56ch] text-base leading-7 text-foreground">
                      {entry.summary}
                    </p>
                  )}
                  {entry.highlights && entry.highlights.length > 0 && (
                    <ul className="mt-3 max-w-[56ch] list-disc space-y-1 pl-5 text-sm leading-6 text-muted marker:text-accent">
                      {entry.highlights.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </FadeIn>
          </li>
        ))}
      </ol>
    </div>
  );
}
