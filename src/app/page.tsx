import Link from "next/link";
import { CopyEmail } from "@/components/CopyEmail";
import { FadeIn } from "@/components/FadeIn";
import { HeroRov } from "@/components/HeroRov";
import { Icon } from "@/components/Icon";
import { MediaRow } from "@/components/Media";
import { Section } from "@/components/Section";
import { work } from "@/data/experience";
import { interests } from "@/data/interests";
import { current, projects } from "@/data/projects";
import { site } from "@/data/site";

const socialLink =
  "group inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-foreground";

export default function Home() {
  const now = current[0];

  return (
    <div>
      {/* ---- Hero ---- */}
      <section className="pt-2 sm:pt-6">
        <div className="grid items-center gap-10 sm:grid-cols-[1fr_auto]">
          <FadeIn>
            <h1 className="text-4xl leading-[1.05] font-semibold tracking-[-0.03em] sm:text-6xl">
              Barad Badri
            </h1>
            <p className="mt-3 text-lg font-medium text-foreground">
              mechanical eng @ uwaterloo
            </p>
            <p className="mt-5 max-w-[46ch] text-lg leading-7 text-muted">
              {site.status}. I design and build things: underwater robots,
              pinball machines, pneumatic engines, and I care a lot about how
              they look while they work.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
              <Link
                href="/projects"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent pr-3.5 pl-4 text-sm font-medium text-on-accent transition-[background-color,transform] duration-150 hover:bg-accent-hover active:scale-[0.98]"
              >
                See projects
                <Icon name="arrow-up-right" />
              </Link>
              <Link
                href="/resume"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-rule px-3.5 text-sm font-medium text-foreground transition-colors hover:border-rule-strong hover:bg-surface-2"
              >
                <Icon name="file-text" />
                Resume
              </Link>
            </div>
          </FadeIn>

          <FadeIn delay={180}>
            <div className="relative mx-auto hidden w-[320px] sm:block">
              {/* soft accent glow behind the figure (no box) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[260px] w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-soft blur-3xl"
              />
              <p className="tag mb-2">FIG. 01 · ROV / MVP</p>
              <HeroRov />
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ---- Currently working on ---- */}
      {now && (
        <Section index="01" tag="In progress" title="Currently working on">
          <FadeIn>
            <article className="themed overflow-hidden rounded-2xl border border-rule bg-surface">
              {now.media && now.media.length > 0 && (
                <div className="border-b border-rule p-4 sm:p-5">
                  <MediaRow items={now.media} />
                </div>
              )}
              <div className="p-5 sm:p-6">
                <div className="flex items-baseline justify-between gap-6">
                  <h3 className="text-lg font-medium">{now.name}</h3>
                  <span className="mono shrink-0 text-xs text-faint">{now.period}</span>
                </div>
                <p className="mt-2 max-w-[60ch] text-base leading-7 text-muted">
                  {now.description}
                </p>
                {now.tools && (
                  <p className="tag mt-4">{now.tools.join("  ·  ")}</p>
                )}
                {now.highlights && (
                  <ul className="mt-4 max-w-[60ch] list-disc space-y-1 pl-5 text-sm leading-6 text-muted marker:text-accent">
                    {now.highlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                )}
              </div>
            </article>
          </FadeIn>
        </Section>
      )}

      {/* ---- Projects ---- */}
      <Section
        index="02"
        tag="Selected builds"
        title="Projects"
        action={
          <Link
            href="/projects"
            className="group hidden shrink-0 items-center gap-1.5 text-sm font-medium text-accent underline-offset-4 hover:underline sm:inline-flex"
          >
            All projects
            <Icon name="arrow-up-right" />
          </Link>
        }
      >
        <ul className="divide-y divide-rule">
          {projects.map((p, i) => (
            <li key={p.name}>
              <FadeIn delay={Math.min(i, 4) * 60}>
                <Link
                  href="/projects"
                  className="group flex items-baseline justify-between gap-6 py-5 transition-colors"
                >
                  <div>
                    <h3 className="text-lg font-medium transition-colors group-hover:text-accent">
                      {p.name}
                    </h3>
                    <p className="mt-1 max-w-[56ch] text-sm leading-6 text-muted">
                      {p.description}
                    </p>
                    {p.tools && <p className="tag mt-2">{p.tools.join("  ·  ")}</p>}
                  </div>
                  <span className="mono shrink-0 pt-1 text-xs text-faint">{p.period}</span>
                </Link>
              </FadeIn>
            </li>
          ))}
        </ul>
      </Section>

      {/* ---- Interests ---- */}
      <Section
        index="03"
        tag="Off the clock"
        title="Interests"
        action={
          <Link
            href="/interests"
            className="group hidden shrink-0 items-center gap-1.5 text-sm font-medium text-accent underline-offset-4 hover:underline sm:inline-flex"
          >
            Explore
            <Icon name="arrow-up-right" />
          </Link>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {interests.map((it, i) => (
            <FadeIn key={it.id} delay={Math.min(i, 4) * 50}>
              <Link
                href={`/interests#${it.id}`}
                className="themed group flex h-full flex-col rounded-xl border border-rule bg-surface p-5 transition-colors hover:border-accent"
              >
                <span className="tag mb-2">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-lg font-medium transition-colors group-hover:text-accent">
                  {it.label}
                </span>
                <span className="mt-1 text-sm leading-6 text-muted">
                  {interestTeaser(it.id)}
                </span>
              </Link>
            </FadeIn>
          ))}
        </div>
      </Section>

      {/* ---- Experience ---- */}
      <Section
        index="04"
        tag="Where I've worked"
        title="Experience"
        action={
          <Link
            href="/experience"
            className="group hidden shrink-0 items-center gap-1.5 text-sm font-medium text-accent underline-offset-4 hover:underline sm:inline-flex"
          >
            Full history
            <Icon name="arrow-up-right" />
          </Link>
        }
      >
        <ol className="divide-y divide-rule">
          {work.map((e, i) => (
            <li key={`${e.org}-${e.period}`}>
              <FadeIn delay={Math.min(i, 4) * 60}>
                <div className="grid gap-x-8 gap-y-1 py-5 sm:grid-cols-[10rem_1fr]">
                  <p className="mono pt-0.5 text-xs text-faint">{e.period}</p>
                  <div>
                    <h3 className="text-base font-medium">{e.title}</h3>
                    <p className="text-sm text-muted">
                      {e.org} · {e.location}
                    </p>
                  </div>
                </div>
              </FadeIn>
            </li>
          ))}
        </ol>
      </Section>

      {/* ---- Contact ---- */}
      <Section index="05" tag="Say hi" title="Get in touch" id="contact">
        <FadeIn>
          <p className="max-w-[52ch] text-base leading-7 text-muted">
            Looking for a Summer 2027 co-op in mechanical engineering, robotics or
            anything hands-on. The fastest way to reach me:
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
            {site.email && <CopyEmail email={site.email} className={socialLink} />}
            <a
              href={site.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className={socialLink}
              aria-label="LinkedIn (opens in a new tab)"
            >
              <Icon name="linkedin" />
              LinkedIn
            </a>
            <a
              href={site.discord}
              target="_blank"
              rel="noopener noreferrer"
              className={socialLink}
              aria-label="Discord (opens in a new tab)"
            >
              <Icon name="discord" />
              Discord
            </a>
          </div>
        </FadeIn>
      </Section>
    </div>
  );
}

function interestTeaser(id: string): string {
  switch (id) {
    case "music":
      return "Indie and shoegaze. Favourite album and artist, with the covers.";
    case "guitar":
      return "Metal, midwest emo, indie, and a clip of me playing.";
    case "cooking":
      return "I LOOOOVEEE cooking. Line-cooked at Shoeless Joe's.";
    case "design":
      return "Posters and layouts I've made in Photoshop and Illustrator.";
    default:
      return "";
  }
}
