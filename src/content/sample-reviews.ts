/**
 * SAMPLE REVIEWS, shown while the store has no real ones yet.
 *
 * Real reviews will come from the Review table (each one tied to a delivered order). Until then
 * every product gets a small set of placeholder reviews, worked out from its slug so a product
 * always shows the same ones. They are never put into the page's structured data (JSON-LD), and
 * while `SAMPLE_REVIEWS` is true the section says they are samples.
 *
 * TODO_BEFORE_LAUNCH: replace with real reviews from the database, or turn this off.
 */
export const SAMPLE_REVIEWS = true;

export type ReviewKind = "idol" | "pooja" | "mala" | "general";

export type SampleReview = {
  readonly id: string;
  readonly name: string;
  readonly city: string;
  readonly rating: number;
  readonly title: string;
  readonly body: string;
  /** e.g. "October 2026". */
  readonly date: string;
};

export type RatingSummary = {
  readonly average: number;
  readonly count: number;
  /** How many reviews gave 5, 4, 3, 2 and 1 stars, in that order. */
  readonly breakdown: readonly [number, number, number, number, number];
};

const people = [
  ["Lakshmi P.", "Visakhapatnam"],
  ["Ravi Kumar", "Hyderabad"],
  ["Sowmya R.", "Vijayawada"],
  ["Anil Varma", "Visakhapatnam"],
  ["Padma S.", "Chennai"],
  ["Srinivas Rao", "Guntur"],
  ["Meena Agarwal", "Bengaluru"],
  ["Kiran T.", "Rajahmundry"],
  ["Divya N.", "Visakhapatnam"],
  ["Suresh Babu", "Kakinada"],
  ["Anitha M.", "Pune"],
  ["Venkat Reddy", "Nellore"],
  ["Harika V.", "Vizianagaram"],
  ["Prakash Jain", "Mumbai"],
] as const;

type Text = { readonly title: string; readonly body: string };

// {name} is replaced with the product's name.
const texts: Record<ReviewKind, { readonly good: readonly Text[]; readonly fair: readonly Text[] }> = {
  idol: {
    good: [
      { title: "Beautiful detailing", body: "The {name} is even more beautiful in person. The face is finely carved and the brass has a warm, even finish. It sits perfectly in our pooja room." },
      { title: "Solid and well made", body: "Good weight to it, clearly real brass. Every ornament and fold of the clothing is sharp. My mother was very happy with it." },
      { title: "Packed with great care", body: "It arrived wrapped in several layers with no scratches at all. The idol looks exactly like the photos. Will order again for Diwali gifts." },
      { title: "Perfect for our new home", body: "We bought the {name} for our griha pravesham. The size is just right for a home mandir and the polish has stayed bright." },
      { title: "Worth every rupee", body: "Compared with what we saw elsewhere, the finish and weight here are much better for the price. The family also helped us choose the right size on the phone." },
      { title: "Divine presence", body: "There is a calm, peaceful expression on the face that photos do not fully show. It has become the centre of our daily pooja." },
    ],
    fair: [
      { title: "Nice, slightly smaller than expected", body: "The idol is lovely and well finished, but it was a little smaller than I imagined. Please check the size in inches before ordering." },
      { title: "Good, delivery took time", body: "Happy with the {name} itself. Delivery took a few days longer than I hoped, but they kept me informed on the phone." },
    ],
  },
  pooja: {
    good: [
      { title: "Lovely quality", body: "The {name} is sturdy and the brass shines beautifully. It makes our daily pooja feel special." },
      { title: "Exactly as described", body: "Size, weight and finish all match the description. Packed safely and arrived quickly." },
      { title: "Great for festivals", body: "Used it for Varalakshmi Vratham and everyone asked where we bought it. Easy to clean with tamarind as they suggested." },
      { title: "Traditional and elegant", body: "It has the old traditional look we wanted, not the thin shiny kind. Good value for real brass." },
      { title: "Helpful family store", body: "I called to ask about cleaning and they explained everything patiently. The product itself is excellent." },
    ],
    fair: [
      { title: "Good, needs regular polishing", body: "Nice piece, but like all brass it darkens if you do not clean it every few weeks. That is expected, just mentioning it." },
      { title: "Decent", body: "Does the job well. I would have liked a slightly heavier base, but overall happy with the purchase." },
    ],
  },
  mala: {
    good: [
      { title: "Authentic beads", body: "The beads are even in size and the knotting between them is neat. It feels good in the hand during japa." },
      { title: "Very peaceful to use", body: "I use the {name} every morning. The thread is strong and the guru bead is well finished." },
      { title: "Well packed", body: "Came in a small cloth pouch inside a box. Looks exactly like the photo." },
      { title: "Good for daily wear", body: "Comfortable and light. Has kept its colour after weeks of daily use." },
    ],
    fair: [
      { title: "Nice, thread a bit long", body: "Beads are good quality. The thread was slightly longer than I wanted, but the store offered to adjust it." },
    ],
  },
  general: {
    good: [
      { title: "Very happy", body: "The {name} is well made and arrived safely. Exactly as shown on the website." },
      { title: "Good quality", body: "Real brass, good weight and a nice finish. Will buy from Sarvalaya again." },
      { title: "Lovely gift", body: "Bought it as a gift for my parents and they loved it. Packed beautifully." },
      { title: "Trusted store", body: "We have been visiting their store in Vizag for years and the online order was just as good." },
    ],
    fair: [{ title: "Good overall", body: "Nice product. Delivery took a little longer than expected, otherwise no complaints." }],
  },
};

/** A small, stable random number generator, seeded from the product's slug. */
function seeded(slug: string) {
  let h = 2166136261;
  for (const ch of slug) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

/** The ratings for a product: mostly 5s and 4s, now and then a 3. Depends only on the slug. */
function ratingsFor(slug: string) {
  const random = seeded(slug);
  const count = 4 + Math.floor(random() * 9); // 4 to 12 reviews
  return Array.from({ length: count }, () => {
    const roll = random();
    return roll < 0.62 ? 5 : roll < 0.92 ? 4 : 3;
  });
}

/** Average, count and star breakdown, for cards and the top of the reviews section. */
export function sampleRatingSummary(slug: string): RatingSummary {
  const ratings = ratingsFor(slug);
  const breakdown = [5, 4, 3, 2, 1].map((stars) => ratings.filter((r) => r === stars).length) as unknown as RatingSummary["breakdown"];
  const average = Math.round((ratings.reduce((sum, r) => sum + r, 0) / ratings.length) * 10) / 10;
  return { average, count: ratings.length, breakdown };
}

// Review dates count back from here, so they never change between visits.
const LATEST = Date.UTC(2026, 10, 28);
const month = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });

/** The reviews themselves: highest rated first, newest first within each rating. */
export function sampleReviews(slug: string, productName: string, kind: ReviewKind): SampleReview[] {
  const ratings = ratingsFor(slug).sort((a, b) => b - a);
  const random = seeded(`${slug}:text`);
  const pool = texts[kind];
  const start = Math.floor(random() * people.length);
  let good = Math.floor(random() * pool.good.length);
  let fair = Math.floor(random() * pool.fair.length);
  let daysAgo = 3 + Math.floor(random() * 10);

  return ratings.map((rating, index) => {
    const text = rating >= 4 ? pool.good[good++ % pool.good.length] : pool.fair[fair++ % pool.fair.length];
    const [name, city] = people[(start + index * 5) % people.length];
    const date = month.format(new Date(LATEST - daysAgo * 86_400_000));
    daysAgo += 6 + Math.floor(random() * 25);
    return {
      id: `${slug}-${index}`,
      name,
      city,
      rating,
      title: text.title,
      body: text.body.replaceAll("{name}", productName),
      date,
    };
  });
}

/** Which set of texts suits a product, from its top-level category. */
export function reviewKind(topCategorySlug: string | undefined): ReviewKind {
  if (topCategorySlug === "god-idols") return "idol";
  if (topCategorySlug === "pooja-essentials") return "pooja";
  if (topCategorySlug === "jap-mala-rudraksha") return "mala";
  return "general";
}
