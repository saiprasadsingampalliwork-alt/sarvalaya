"use client";

import { useEffect } from "react";

/** Tells the editor around this preview how tall it is, so the frame fits it without scrolling. */
export function HeightReporter() {
  useEffect(() => {
    const root = document.getElementById("preview-root");
    if (window.parent === window || !root) return;
    const send = () => window.parent.postMessage({ type: "section-preview-height", height: Math.ceil(root.getBoundingClientRect().height) }, window.location.origin);
    const observer = new ResizeObserver(send);
    observer.observe(root);
    send();
    return () => observer.disconnect();
  }, []);
  return null;
}
