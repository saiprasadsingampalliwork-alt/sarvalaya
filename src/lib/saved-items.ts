"use client";

import { useSyncExternalStore } from "react";

/**
 * The wishlist and the recently viewed list, kept in this browser (localStorage) as lists of
 * product slugs, newest first. No sign-in needed. Every component reading a list updates when
 * it changes, in this tab and in other tabs.
 */
export type SavedList = "wishlist" | "recent";

const keys: Record<SavedList, string> = { wishlist: "sarvalaya-wishlist", recent: "sarvalaya-recently-viewed" };
const limits: Record<SavedList, number> = { wishlist: 60, recent: 12 };
const EVENT = "sarvalaya-saved-change";
const EMPTY: readonly string[] = [];

// The last value read per list, so the same array is returned until the stored text changes.
const cache = new Map<SavedList, { raw: string | null; value: readonly string[] }>();

function read(list: SavedList): readonly string[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(keys[list]);
  } catch {
    return EMPTY;
  }
  const cached = cache.get(list);
  if (cached && cached.raw === raw) return cached.value;
  let value: readonly string[] = EMPTY;
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    if (Array.isArray(parsed)) value = parsed.filter((item): item is string => typeof item === "string").slice(0, limits[list]);
  } catch {
    value = EMPTY;
  }
  cache.set(list, { raw, value });
  return value;
}

function write(list: SavedList, value: readonly string[]) {
  try {
    localStorage.setItem(keys[list], JSON.stringify(value.slice(0, limits[list])));
  } catch {
    // Private browsing or storage full: the list simply is not kept.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || Object.values(keys).includes(event.key)) onChange();
  };
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** The slugs in a list, newest first. Empty while the page is first drawn on the server. */
export function useSavedList(list: SavedList): readonly string[] {
  return useSyncExternalStore(
    subscribe,
    () => read(list),
    () => EMPTY,
  );
}

/** Add a slug to the front of a list (moving it there if it is already in it). */
export function addSaved(list: SavedList, slug: string) {
  write(list, [slug, ...read(list).filter((item) => item !== slug)]);
}

export function removeSaved(list: SavedList, slug: string) {
  write(list, read(list).filter((item) => item !== slug));
}

/** Add or remove; returns true when the slug is now in the list. */
export function toggleSaved(list: SavedList, slug: string) {
  const has = read(list).includes(slug);
  if (has) removeSaved(list, slug);
  else addSaved(list, slug);
  return !has;
}
