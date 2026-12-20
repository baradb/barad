"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CopyEmailIcon } from "@/components/CopyEmailIcon";
import { Icon } from "@/components/Icon";
import { TabGroup, TabLabel, useTabHover } from "@/components/tabs";
import { ThemeToggle } from "@/components/ThemeToggle";
import { TypedName } from "@/components/TypedName";
import { site } from "@/data/site";

const links = [
  { href: "/", label: "About", also: [] as string[] },
  { href: "/experience", label: "Experience", also: ["/resume"] },
  { href: "/projects", label: "Projects", also: [] as string[] },
  { href: "/interests", label: "Interests", also: [] as string[] },
];

const iconLink =
  "inline-flex h-9 w-9 items-center justify-center rounded-full border border-rule text-faint transition-colors hover:border-rule-strong hover:text-foreground";

function NavLink({
  href,
  label,
  index,
  active,
}: {
  href: string;
  label: string;
  index: number;
  active: boolean;
}) {
  const hover = useTabHover(index);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      {...hover}
      className="group inline-flex min-h-11 items-center rounded-lg px-2.5"
    >
      <TabLabel index={index} selected={active}>
        {label}
      </TabLabel>
    </Link>
  );
}

/** Sticky top bar: name, nav, theme toggle. The name types itself on first load. */
export function Header() {
  const pathname = usePathname();
  const selected = links.findIndex((l) =>
    l.href === "/"
      ? pathname === "/"
      : [l.href, ...l.also].some((h) => pathname.startsWith(h)),
  );

  return (
    <header className="sticky top-0 z-40 -mx-6 mb-10 border-b border-rule bg-background/80 px-6 backdrop-blur-md sm:-mx-8 sm:px-8">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 py-4">
        <Link
          href="/"
          aria-label={`${site.name}, home`}
          className="inline-flex items-center rounded-lg"
        >
          <span className="block text-lg font-semibold tracking-[-0.02em] sm:text-xl">
            <TypedName text={site.name} />
          </span>
        </Link>

        <div className="flex items-center gap-1 sm:gap-2">
          <nav aria-label="Primary" className="hidden sm:block">
            <TabGroup
              selected={selected}
              className="flex w-fit flex-wrap text-sm font-medium"
            >
              {links.map((link, i) => (
                <NavLink
                  key={link.href}
                  href={link.href}
                  label={link.label}
                  index={i}
                  active={i === selected}
                />
              ))}
            </TabGroup>
          </nav>

          {/* Social logos, top-right. Icon-only; labels live in aria-label. */}
          <div className="flex items-center gap-1.5 sm:ml-2 sm:border-l sm:border-rule sm:pl-3">
            {site.email && (
              <CopyEmailIcon email={site.email} className={iconLink} />
            )}
            <a
              href={site.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className={iconLink}
              aria-label="LinkedIn (opens in a new tab)"
            >
              <Icon name="linkedin" size={16} />
            </a>
            <a
              href={site.discord}
              target="_blank"
              rel="noopener noreferrer"
              className={iconLink}
              aria-label="Discord (opens in a new tab)"
            >
              <Icon name="discord" size={16} />
            </a>
          </div>

          <ThemeToggle />
        </div>
      </div>

      {/* Phone nav: a compact scrollable row under the bar. */}
      <nav aria-label="Primary" className="-mx-6 overflow-x-auto px-6 pb-3 sm:hidden">
        <TabGroup
          selected={selected}
          className="flex w-max gap-1 text-sm font-medium"
        >
          {links.map((link, i) => (
            <NavLink
              key={link.href}
              href={link.href}
              label={link.label}
              index={i}
              active={i === selected}
            />
          ))}
        </TabGroup>
      </nav>
    </header>
  );
}
