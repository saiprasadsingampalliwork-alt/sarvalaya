"use client";

import { useState, useSyncExternalStore } from "react";
import { useToast } from "@/components/ui/toast";

const noop = () => () => {};

/**
 * Share a piece: on WhatsApp (how most families pass a product around), through the phone's
 * own share sheet where there is one, or by copying the link.
 */
export function ShareProduct({ url, name }: { url: string; name: string }) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  // The phone's share sheet exists only in the browser, and not in every browser.
  const canShare = useSyncExternalStore(noop, () => typeof navigator.share === "function", () => false);
  const text = `Have a look at ${name} from Sarvalaya: ${url}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      showToast("Link copied.");
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      showToast("Could not copy the link. Please copy it from the address bar.");
    }
  };

  const share = async () => {
    try {
      await navigator.share({ title: name, text: `Have a look at ${name} from Sarvalaya`, url });
    } catch {
      // Closed the share sheet: nothing to do.
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
      <span className="text-cream/70">Share</span>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(text)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center gap-2 text-cream hover:text-gold"
      >
        <WhatsAppIcon />
        WhatsApp
      </a>
      {canShare ? (
        <button type="button" onClick={share} className="inline-flex min-h-11 items-center gap-2 text-cream hover:text-gold">
          <ShareIcon />
          More
        </button>
      ) : null}
      <button type="button" onClick={copy} className="inline-flex min-h-11 items-center gap-2 text-cream hover:text-gold">
        <LinkIcon />
        {copied ? "Copied" : "Copy link"}
      </button>
    </div>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 text-gold" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 20l1.2-3.9A8.2 8.2 0 1 1 8 19.1L4 20Z" />
      <path d="M9.2 8.4c.2-.4.5-.4.8-.4h.4c.2 0 .4.1.5.4l.6 1.4c.1.2 0 .4-.1.6l-.5.6c.6 1.1 1.5 1.9 2.6 2.5l.6-.6c.2-.2.4-.2.6-.1l1.4.6c.3.1.4.3.4.5v.4c0 .3-.1.6-.4.8-.5.4-1.2.6-1.9.4-2.4-.6-4.4-2.6-5-5-.2-.7 0-1.4.4-1.9Z" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 text-gold" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 15V4M8 8l4-4 4 4" />
      <path d="M6 11H5v9h14v-9h-1" />
    </svg>
  );
}

function LinkIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 text-gold" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1" />
    </svg>
  );
}
