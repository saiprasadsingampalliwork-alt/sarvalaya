/**
 * The best photo shape and size for each place the shop shows uploaded photos, so the staff panel
 * can advise before uploading.
 *
 * The shop never stretches a photo: it fills each frame and trims what doesn't fit (object-cover).
 * A photo of the right shape loses nothing; one that is too small looks soft when enlarged.
 * Keep these in step with the frames in the shop's components.
 */
export type PhotoGuide = {
  /** Width ÷ height of the frame. */
  ratio: number;
  shape: string;
  /** Recommended size, in pixels. */
  size: string;
  /** Narrower than this looks soft on large screens. */
  minWidth: number;
  /** Larger photos are scaled down to this (longest side) in the browser before uploading. */
  maxSide: number;
  tip: string;
  /** The frame shapes the photo is shown in (for the focal point picker's previews). */
  frames: { label: string; ratio: number }[];
};

export const photoGuides = {
  // Product cards, the product page gallery and the cart: square frames.
  product: {
    ratio: 1,
    shape: "square (1:1)",
    size: "1600 × 1600 px",
    minWidth: 1000,
    maxSide: 2000,
    tip: "Centre the piece with a little space around it, on a plain background. The product page zooms in, so larger is better.",
    frames: [{ label: "Cards and product page", ratio: 1 }],
  },
  // Hero carousel: the photo fills the right side of the banner (about a square on computers, a
  // narrow upright strip on phones), anchored to the right edge.
  hero: {
    ratio: 16 / 9,
    shape: "wide (16:9)",
    size: "2400 × 1350 px",
    minWidth: 1600,
    maxSide: 2600,
    tip: "Put the idol in the right third. The left side fades behind the slide’s text, and phones show only a narrow strip around the idol.",
    frames: [
      { label: "Computer", ratio: 1.05 },
      { label: "Phone", ratio: 0.55 },
    ],
  },
  // Shop by Occasion tiles change shape with the screen (wide, square-ish or upright).
  occasion: {
    ratio: 4 / 3,
    shape: "landscape (4:3)",
    size: "1600 × 1200 px",
    minWidth: 1000,
    maxSide: 1800,
    tip: "Keep the subject in the middle: the tiles change shape on phones, so the edges may be trimmed. The bottom sits under the name.",
    frames: [
      { label: "Wide tile", ratio: 1.7 },
      { label: "Small tile", ratio: 1.3 },
      { label: "Phone", ratio: 0.65 },
    ],
  },
  // Crafted in Sacred Materials: one 16:9 photo with a zoom point per material.
  materials: {
    ratio: 16 / 9,
    shape: "wide (16:9)",
    size: "1920 × 1080 px",
    minWidth: 1600,
    maxSide: 2400,
    tip: "Lay the materials side by side. The photo zooms in on each one, so use the largest photo you have.",
    frames: [{ label: "Photo", ratio: 16 / 9 }],
  },
  // Pooja Guides: the featured guide's 16:9 photo.
  guide: {
    ratio: 16 / 9,
    shape: "wide (16:9)",
    size: "1600 × 900 px",
    minWidth: 1000,
    maxSide: 1800,
    tip: "A calm scene with the subject in the middle.",
    frames: [{ label: "Photo", ratio: 16 / 9 }],
  },
  // Shop by Festival on the home page: round photos, the name underneath.
  festivalCircle: {
    ratio: 1,
    shape: "square (1:1)",
    size: "800 × 800 px",
    minWidth: 400,
    maxSide: 1200,
    tip: "Centre the subject: the photo is cut to a circle, so the corners don’t show.",
    frames: [{ label: "Circle", ratio: 1 }],
  },
  // Shop by Category on the home page: upright cards, the name under the photo.
  categoryTile: {
    ratio: 4 / 5,
    shape: "upright (4:5)",
    size: "1000 × 1250 px",
    minWidth: 600,
    maxSide: 1400,
    tip: "Fill the frame with the piece, centred. The card is small, so a clear, close photo reads best.",
    frames: [{ label: "Card", ratio: 4 / 5 }],
  },
  // Category and festival tiles: short tiles with the name over the bottom.
  collection: {
    ratio: 4 / 3,
    shape: "landscape (4:3)",
    size: "1200 × 900 px",
    minWidth: 800,
    maxSide: 1400,
    tip: "Keep the subject in the upper middle: the name sits over the bottom of the picture.",
    frames: [
      { label: "Computer", ratio: 1.45 },
      { label: "Phone", ratio: 1.95 },
    ],
  },
} satisfies Record<string, PhotoGuide>;

export type PhotoGuideKey = keyof typeof photoGuides;

/**
 * Advice on a chosen photo, from its pixel size: empty when it fits well.
 * More than 12% off the frame's shape is trimmed noticeably.
 */
export function photoFitAdvice(width: number, height: number, guide: PhotoGuide): string[] {
  const advice: string[] = [];
  const ratio = width / height;
  const off = ratio / guide.ratio;
  if (off > 1.12) advice.push(`It’s wider than the frame (${width} × ${height} px), so the sides will be trimmed. Best: ${guide.shape}, e.g. ${guide.size}.`);
  else if (off < 1 / 1.12) advice.push(`It’s taller than the frame (${width} × ${height} px), so the top and bottom will be trimmed. Best: ${guide.shape}, e.g. ${guide.size}.`);
  if (width < guide.minWidth) advice.push(`It’s small (${width} px wide) and may look blurry on large screens. Use at least ${guide.minWidth} px wide.`);
  return advice;
}

/** A focal point: "x% y%" (across, down), used as the photo's CSS object-position. */
export const FOCUS_PATTERN = /^(100|[1-9]?\d)% (100|[1-9]?\d)%$/;

/** The focal point if it's valid, else null (centred). */
export function cleanFocus(value: unknown): string | null {
  return typeof value === "string" && FOCUS_PATTERN.test(value.trim()) && value.trim() !== "50% 50%" ? value.trim() : null;
}

/** Style for a photo with a focal point; nothing when it's centred. */
export function focusStyle(focus: string | null | undefined) {
  return focus ? { objectPosition: focus } : undefined;
}
