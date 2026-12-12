import type { HomeSection } from "@/lib/settings";

/** "20 Oct, 6:00 pm", in the shop's time zone (the staff panel is used in India). */
export function formatShopTime(iso: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date(iso));
}

/** A line about when a scheduled section shows, or null when it has no schedule. */
export function scheduleText(section: Pick<HomeSection, "showFrom" | "showUntil">, now: Date) {
  const { showFrom, showUntil } = section;
  if (!showFrom && !showUntil) return null;
  if (showUntil && now >= new Date(showUntil)) return `Schedule ended ${formatShopTime(showUntil)}`;
  if (showFrom && now < new Date(showFrom)) return `Starts ${formatShopTime(showFrom)}${showUntil ? `, ends ${formatShopTime(showUntil)}` : ""}`;
  return showUntil ? `Showing until ${formatShopTime(showUntil)}` : `Showing since ${formatShopTime(showFrom!)}`;
}

/** An ISO time as the value of a datetime-local input, in India time: "2026-10-20T18:00". */
export function toShopInput(iso: string | null) {
  if (!iso) return "";
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Kolkata" })
      .formatToParts(new Date(iso))
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}
