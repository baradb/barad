import { existsSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import Image from "next/image";
import { FadeIn } from "@/components/FadeIn";
import { Icon } from "@/components/Icon";
import { site } from "@/data/site";

export const metadata: Metadata = {
  title: "Resume",
};

// Download link: a bordered button matching the new world.
const quietLink =
  "group inline-flex min-h-11 items-center gap-2 rounded-lg border border-rule px-3.5 text-sm font-medium text-foreground transition-colors hover:border-rule-strong hover:bg-surface-2";

const inPublic = (url: string) =>
  existsSync(path.join(process.cwd(), "public", url.replace(/^\//, "")));

export default function ResumePage() {
  // Checked on the server so the page can say plainly what is missing.
  const hasPdf = inPublic(site.resume);
  const hasImage = inPublic(site.resumeImage.src);

  return (
    <div>
      <FadeIn>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <p className="tag mb-3">04 / Document</p>
            <h1 className="text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
              Resume
            </h1>
          </div>
          {hasPdf && (
            <a
              href={site.resume}
              download="Barad_Badri_Resume.pdf"
              className={quietLink}
              aria-label="Download resume PDF"
            >
              <Icon name="download" />
              Download PDF
            </a>
          )}
        </div>
      </FadeIn>

      <FadeIn delay={80}>
        {hasImage ? (
          <div className="themed mt-8 overflow-hidden rounded-xl border border-rule bg-white shadow-[0_18px_40px_-24px_hsl(var(--shadow-color)/0.5)]">
            <Image
              src={site.resumeImage.src}
              width={site.resumeImage.width}
              height={site.resumeImage.height}
              alt="Barad Badri's resume: education at the University of Waterloo, work experience, projects and technical skills. Download the PDF for text you can select."
              sizes="(min-width: 672px) 672px, 100vw"
              priority
              className="h-auto w-full"
            />
          </div>
        ) : hasPdf ? (
          <p className="mt-6 max-w-[52ch] text-base leading-7 text-muted">
            Use the button above to download the resume.
          </p>
        ) : (
          <p className="mt-6 max-w-[52ch] text-base leading-7 text-muted">
            The resume isn&apos;t posted yet.
          </p>
        )}
      </FadeIn>
    </div>
  );
}
