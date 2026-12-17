import { cn } from "@/lib/cn";

/** Line icons for the staff panel, drawn on a 24px grid with a 1.7px stroke. */
const paths = {
  overview: "M3 12.5 12 4l9 8.5M5.5 10.5V20h5v-5.5h3V20h5v-9.5",
  orders: "M6 3h12l1 4H5l1-4Zm-1 4h14v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7Zm4 4a3 3 0 0 0 6 0",
  customers: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9c.6-3.4 3-5.5 6-5.5s5.4 2.1 6 5.5M16 4.5a3.3 3.3 0 0 1 0 6.3M18 14.8c1.7.7 2.8 2.5 3.2 5.2",
  discounts: "M20 13.5 13.5 20a1.5 1.5 0 0 1-2.1 0L4 12.6V4h8.6l7.4 7.4a1.5 1.5 0 0 1 0 2.1ZM8 8h.01",
  products: "M12 3 20 7.5v9L12 21l-8-4.5v-9L12 3Zm0 0v18M4 7.5l8 4.5 8-4.5",
  categories: "M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z",
  festivals: "M12 3c1.5 2.5 3 3.8 3 6a3 3 0 0 1-6 0c0-2.2 1.5-3.5 3-6Zm-7 18h14M7 21c0-3 2.2-5.5 5-5.5s5 2.5 5 5.5M12 12v3.5",
  homepage: "M3 5h18v14H3V5Zm0 4h18M7 13h6M7 16h4",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.3l2-1.6-2-3.4-2.4 1a7.5 7.5 0 0 0-2.2-1.3L14.3 3h-4l-.4 2.4a7.5 7.5 0 0 0-2.2 1.3l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.6l-2 1.6 2 3.4 2.4-1a7.5 7.5 0 0 0 2.2 1.3l.4 2.4h4l.4-2.4a7.5 7.5 0 0 0 2.2-1.3l2.4 1 2-3.4-2-1.6c.1-.4.1-.9.1-1.3Z",
  callbacks: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1Zm10-1a6 6 0 0 1 6 6m-6-2.5A2.5 2.5 0 0 1 17.5 9",
  subscribers: "M3 6h18v12H3V6Zm0 0 9 7 9-7",
  messages: "M4 5h16v11H9l-5 4V5Zm4 5h8m-8 3h5",
  whatsapp: "M12 3.5a8.5 8.5 0 0 0-7.3 12.8L3.5 20.5l4.3-1.2A8.5 8.5 0 1 0 12 3.5Zm-3 5c.4 2.6 2.2 4.8 5 6l1.4-1.4 2 1-.6 1.6c-3.8.4-8.4-4.2-8-8L10.4 7l1 2L10 10.3",
  staff: "M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6.5 9c.7-3.6 3.3-6 6.5-6s5.8 2.4 6.5 6M18.5 3.5l1 1.8 2 .3-1.5 1.4.4 2-1.9-1-1.9 1 .4-2L15.5 5.6l2-.3 1-1.8Z",
  account: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9c.8-4 3.6-6.5 7-6.5s6.2 2.5 7 6.5",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6 6 18",
  plus: "M12 5v14M5 12h14",
  external: "M14 4h6v6m0-6-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  up: "m6 15 6-6 6 6",
  down: "m6 9 6 6 6-6",
  trash: "M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3",
  image: "M4 5h16v14H4V5Zm0 11 4.5-4.5 4 4L15 13l5 5M15.5 9.5h.01",
  download: "M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14",
  rupee: "M7 5h10M7 9h10M9 5c3.5 0 5 1.6 5 4s-1.5 4-5 4H7l7 7",
  alert: "M12 4 21 20H3L12 4Zm0 6v4m0 3h.01",
  sparkle: "M12 3c.5 4.5 2 6 6.5 6.5-4.5.5-6 2-6.5 6.5-.5-4.5-2-6-6.5-6.5C10 9 11.5 7.5 12 3Zm6.5 11c.2 1.8.9 2.5 2.5 2.7-1.6.2-2.3.9-2.5 2.6-.2-1.7-.9-2.4-2.5-2.6 1.6-.2 2.3-.9 2.5-2.7Z",
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-5 shrink-0", className)} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
