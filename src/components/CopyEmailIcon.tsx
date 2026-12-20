"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";

const RESET_MS = 1600;

/**
 * Icon-only email button for the header: clicking copies the address to the
 * clipboard and the icon briefly becomes a check. Falls back to mailto only if
 * the clipboard is blocked. Announces the copy to screen readers.
 */
export function CopyEmailIcon({ email, className = "" }: { email: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      window.location.href = `mailto:${email}`;
      return;
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), RESET_MS);
  }

  return (
    <>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? "Email address copied" : `Copy email address ${email}`}
        className={className}
      >
        <Icon name={copied ? "check" : "mail"} size={16} className={copied ? "text-accent" : ""} />
      </button>
      <span role="status" className="sr-only">
        {copied ? "Email address copied" : ""}
      </span>
    </>
  );
}
