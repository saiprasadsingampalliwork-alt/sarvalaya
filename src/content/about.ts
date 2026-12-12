import type { SketchName } from "@/app/(store)/about/sketches";

/**
 * Words and photos for the About page, from the client's "Sarvalaya – About Us" document.
 * Business facts (address, hours, phone) live in src/config/store.ts instead.
 *
 * TODO_CONFIRM: the photos are stand-ins from assets/. Swap in photos of the family, the
 * Rathod Square showroom and the team when the client sends them.
 */

export const aboutHero = {
  eyebrow: "OUR STORY",
  title: "Sarvalaya",
  tagline: "Brass and copper, chosen with care. Gifted with love.",
  // Shown one after another in the arch beside the title.
  // TODO_CONFIRM: stand-ins; swap in photos of the showroom or the family when the client sends them.
  photos: [
    { url: "/assets/brass-diyas.jpg", alt: "Polished brass standing diyas with lotus bases" },
    { url: "/assets/ganesha.jpg", alt: "Polished brass idol of seated Lord Ganesha" },
    { url: "/assets/brass-bell.jpg", alt: "Polished brass temple bell with an ornate handle" },
    { url: "/assets/lakshmi.jpg", alt: "Polished brass idol of standing Goddess Lakshmi" },
  ],
};

/**
 * The family story's moments, grouped into chapters in aboutStory below. Short headings are ours; the text is the client's.
 * Each moment is shown with a pair of line sketches (see src/app/about/sketches.tsx).
 */
export const aboutTimeline: {
  mark: string;
  title: string;
  // Optional: a name shown large on its own line under the title, underlined as it scrolls in.
  highlight?: string;
  // Optional: a small badge above the title.
  badge?: string;
  text: string;
  // Two line sketches per moment (see src/app/about/sketches.tsx for the names).
  sketches: { name: SketchName; label: string }[];
}[] = [
  {
    mark: "1977",
    title: "Rathod Sons opens",
    text: "Our story began in 1977, when Shri Bastimal Jain Rathod and Smt. Vimala Jain opened Rathod Sons in Visakhapatnam, so families could buy kitchen utensils and household needs in one place.",
    sketches: [
      { name: "shop", label: "Line sketch of the first Rathod Sons shopfront with utensils in its windows" },
      { name: "utensils", label: "Line sketch of a tiffin carrier, a brass handi, a kadai, tumblers and ladles on a rail" },
    ],
  },
  {
    mark: "1977 – Now",
    title: "Growing across the city",
    text: "Over nearly five decades, Rathod Sons grew into several stores across the city. Today it is run by their sons, Shri Amit Jain Rathod and Shri Sumit Jain Rathod.",
    sketches: [
      { name: "city", label: "Line sketch of several shopfronts in a row, with hills, the sun and the sea" },
      { name: "counter", label: "Line sketch of a shop counter with a balance scale, an open ledger, a cash box and an Est. 1977 sign" },
    ],
  },
  {
    mark: "2017",
    title: "Sarvalaya begins",
    text: "Sarvalaya was the brainchild of Shri Amit Jain Rathod. Brass, copper and deities were once a small section at Rathod Sons, but he saw the demand for them growing and believed they deserved a store of their own. In 2017, he started Sarvalaya in Allipuram to bring every pooja and spiritual need under one roof, from daily pooja essentials to temple articles like gopura kalasams, temple bells and hundis.",
    sketches: [
      { name: "idol", label: "Line sketch of a seated Ganesha holding lotus flowers and a bowl of laddus, with his mouse, and a diya on either side" },
      { name: "lamps", label: "Line sketch of a hanging temple bell, a standing diya and a kalasam" },
    ],
  },
  {
    mark: "Today",
    badge: "Woman entrepreneur",
    title: "The woman behind Sarvalaya,",
    highlight: "Smt. Manisha Rathod",
    // Reworded from the client's text to credit her role; TODO_CONFIRM with the family.
    text: "As Sarvalaya grew, Smt. Manisha Rathod took the lead. Today she runs the store and everything in it, from choosing each piece to making sure every family leaves with exactly what they came for.",
    sketches: [
      { name: "thali", label: "Line sketch of a pooja thali with a lit diya, kumkum, flowers and incense" },
      { name: "shelves", label: "Line sketch of store shelves with idols, diyas, an urli, pots and copper bottles" },
    ],
  },
  {
    mark: "2026",
    title: "A new home at Rathod Square",
    text: "In 2026, Sarvalaya moved to its new home inside Rathod Square at Daba Gardens: a 3,200 sq ft showroom spread across two floors.",
    sketches: [
      { name: "building", label: "Line sketch of the two-floor Rathod Square showroom" },
      { name: "interior", label: "Line sketch of the showroom inside: a staircase to the second floor, a chandelier and display cases" },
    ],
  },
  {
    mark: "Now",
    title: "Sarvalaya goes online",
    text: "Now their daughter, Chavee Rathod, is taking Sarvalaya online for a new generation. She completed her master's in Innovation and Entrepreneurship at the University of Warwick in the UK, majoring in e-commerce, and wrote her dissertation on how to build Sarvalaya online. Seeing more young people turn to spirituality and tradition, she came back to Vizag to make it happen.",
    sketches: [
      { name: "online", label: "Line sketch of a laptop and a phone, each showing a diya" },
      { name: "delivery", label: "Line sketch of a delivery scooter with a parcel, heading to a map pin over a house" },
    ],
  },
];

/**
 * The story told as a scroll: an opening, then three chapters that group the moments above.
 * Chapter names are ours (drawn from the client's text); the moments
 * keep the client's words. `split` is the year shown in two halves on the chapter's title screen.
 */
export const aboutStory = {
  opening: {
    left: "Since",
    right: "1977",
    image: { url: "/assets/brass-diyas.jpg", alt: "Polished brass standing diyas with lotus bases" },
    text: "From a single store in Visakhapatnam to Sarvalaya online, three generations of the Rathod family.",
  },
  chapters: [
    {
      id: "chapter-rathod-sons",
      name: "Rathod Sons",
      range: "1977 – 2016",
      split: ["19", "77"],
      tone: "cream",
      moments: aboutTimeline.slice(0, 2),
    },
    {
      id: "chapter-sarvalaya",
      name: "Sarvalaya begins",
      range: "2017 – 2025",
      split: ["20", "17"],
      tone: "saffron",
      moments: aboutTimeline.slice(2, 4),
    },
    {
      id: "chapter-new",
      name: "A new chapter",
      range: "2026 – Now",
      split: ["20", "26"],
      tone: "band",
      moments: aboutTimeline.slice(4),
    },
  ],
  closing: {
    eyebrow: "The story continues",
    title: "With you",
    text: "Families anywhere can now find pieces in brass, copper and bronze that are used every day and passed down to the next generation.",
    links: [
      { label: "Shop the collection", href: "/shop" },
      { label: "Visit us", href: "/contact" },
    ],
  },
} as const;

/** Key numbers from the story. */
export const aboutStats = [
  { value: "1977", label: "A family business since" },
  { value: "50,000+", label: "Customers served" },
  { value: "3,200 sq ft", label: "Showroom across two floors" },
];

export const aboutToday = {
  label: "Today",
  text: "We have served more than 50,000 customers and stood beside Vizag families through weddings, gruhapravesams, vratams and festivals. Now Sarvalaya is online, so families anywhere can find pieces in brass, copper and bronze that are used every day, polished before every festival and passed down to the next generation.",
};

export const aboutGuide = {
  label: "We guide you",
  title: "More than a shop",
  paragraphs: [
    "Our trained staff don't just sell. If you're not sure what you need, just tell them what it's for: a gift, a festival coming up or a pooja at home. They will help you choose the right pieces and make sure nothing is missed.",
    "Our website works the same way. It doesn't just list products; it guides you based on your need. Shop by occasion, festival or pooja, follow our guides on what each one needs, or message our team on WhatsApp for the same personal help you get in the store.",
  ],
  image: { url: "/assets/artisan.jpg", alt: "Artisan finishing a brass Ganesha idol at a wooden workbench" },
};

/** Photo sets shown in the gallery; the labels switch between sets of up to three square photos. */
export const aboutGallery = [
  {
    label: "Materials",
    photos: [
      { url: "/assets/brass-diyas.jpg", alt: "Polished brass standing diyas with lotus bases" },
      { url: "/assets/japa-malas.jpg", alt: "Rudraksha and tulsi wood japa malas coiled side by side" },
      { url: "/assets/mandir-starter.jpg", alt: "Small brass Ganesha on a wooden shrine with a diya and bell" },
    ],
  },
  {
    label: "Daily worship",
    photos: [
      { url: "/assets/daily-worship.jpg", alt: "Brass aarti thali with a lit diya, bell, and incense" },
      { url: "/assets/pooja-thali.jpg", alt: "Brass pooja thali with a lit diya, bell, kumkum bowl, and spoon" },
      { url: "/assets/incense-dhoop.jpg", alt: "Incense sticks and dhoop cones in a small brass holder" },
    ],
  },
  {
    label: "Pooja sets",
    photos: [
      { url: "/assets/pooja-set.jpg", alt: "Brass pooja thali with a small Ganesha idol, diya, and bell" },
      { url: "/assets/ganesh-lakshmi-set.jpg", alt: "Brass Ganesh and Lakshmi idols on one pedestal" },
      { url: "/assets/shiva-parivar-set.jpg", alt: "Brass Shiva, Parvati, and Ganesha seated together on one pedestal" },
    ],
  },
];

/**
 * The ranges, shown as an index. The short names are ours; each description is the client's.
 * Ranges with a shop category link there; the rest link to the whole shop until they have one.
 * TODO_CONFIRM: several photos are stand-ins (there are no photos yet of cookware and kansa,
 * copper, urlis, or clothing and jewellery). Swap them when the client sends their own.
 */
export const aboutRange = {
  label: "What you will find",
  title: "Brass, copper and bronze, for every occasion",
  // Shown under the list. Drawn from the client's "We guide you" text.
  closing: {
    text: "Not sure what you need? Tell us what it's for, and our team will help you choose.",
    links: [
      { label: "Shop the collection", href: "/shop" },
      { label: "Talk to us", href: "/contact" },
    ],
  },
  items: [
    {
      name: "For the mandir",
      href: "/shop?category=pooja-essentials",
      action: "Shop",
      text: "Brass pooja sets, thalis, diyas and deities for the home mandir",
      image: { url: "/assets/pooja-set.jpg", alt: "Brass pooja thali with a small Ganesha idol, diya, and bell" },
    },
    {
      name: "Temple articles",
      href: "/shop?category=bells-shankh",
      action: "Shop",
      text: "Temple articles: gopura kalasams, temple bells, hundis and aarti items",
      image: { url: "/assets/brass-bell.jpg", alt: "Polished brass temple bell" },
    },
    {
      name: "Cookware & kansa",
      href: "/shop",
      action: "Shop",
      text: "Brass cookware and bronze (kansa) serveware for everyday meals",
      image: { url: "/assets/pooja-thali.jpg", alt: "Brass thali with a diya, bell, kumkum bowl, and spoon" },
    },
    {
      name: "Copper",
      href: "/shop",
      action: "Shop",
      text: "Copper bottles, glasses and water tanks",
      image: { url: "/assets/materials-banner.jpg", alt: "Brass, marble, panchdhatu and carved wood laid side by side" },
    },
    {
      name: "Urlis & decor",
      href: "/shop",
      action: "Shop",
      text: "Urlis and home decor for festivals and everyday living",
      image: { url: "/assets/diwali-pooja.jpg", alt: "Brass Ganesha and Lakshmi on one pedestal, ringed by lit brass diyas" },
    },
    {
      name: "Clothing, jewellery & vastu",
      href: "/shop",
      action: "Shop",
      text: "Pooja clothing, temple jewellery, vastu products and yantras",
      image: { url: "/assets/navratri.jpg", alt: "Standing brass Lakshmi idol ringed by lit diyas and marigolds" },
    },
    {
      name: "Pelli sare & festival gifts",
      href: "/shop",
      action: "Shop",
      text: "Pelli sare items, return gifts and festival boxes",
      image: { url: "/assets/wedding-gifts.jpg", alt: "Brass thali with a seated Lakshmi idol, two lit diyas and a bell" },
    },
    {
      name: "Gift hampers",
      href: "/shop",
      action: "Shop",
      text: "Custom gift hampers and corporate gifting",
      image: { url: "/assets/ganesh-lakshmi-set.jpg", alt: "Brass Ganesh and Lakshmi idols on one pedestal" },
    },
  ],
};

/** Quotes from the family, with permission (from the client's document). */
export const aboutVoices = [
  {
    quote:
      "Brass and copper were a small corner of our store, but I kept seeing families come back for them, for every wedding, every festival, every new home. I knew these pieces deserved a home of their own. That is how Sarvalaya began.",
    name: "Amit Jain Rathod",
    role: "Founder",
  },
  {
    quote:
      "Families don't come back to us only for what we sell. They come back because we listen. Whether it is a daughter's pelli sare or a first Varalakshmi Vratham, we make sure nothing is missed, just as we would for our own home.",
    name: "Manisha Rathod",
    role: "Runs Sarvalaya today",
  },
  {
    quote:
      "My generation is turning to spirituality in its own way, but often doesn't know where to begin. I wanted to bring the care my parents give every customer in the store to anyone, anywhere, with just a few clicks.",
    name: "Chavee Rathod",
    role: "Leading Sarvalaya online",
  },
];

export const aboutPromises = {
  label: "Our promise to you",
  title: "What you can count on",
  items: [
    {
      icon: "material",
      title: "Real metal, clearly described",
      text: "Every product lists its metal, size and weight, so you know exactly what you are buying.",
    },
    {
      icon: "tag",
      title: "Same price, online and in store",
      text: "You pay the same whether you shop on our website or visit us in Vizag.",
    },
    {
      icon: "handmade",
      title: "Made to last",
      text: "Many of our pieces are handcrafted by skilled artisans. Small differences in shape and finish are what make each piece unique.",
    },
    {
      icon: "care",
      title: "Care after you buy",
      text: "We guide you on how to clean and maintain your brass and copper, and offer polishing at our store.",
    },
    {
      icon: "whatsapp",
      title: "Support from real people",
      text: "Talk to our team on WhatsApp or visit us. We are happy to help you choose.",
    },
  ],
};

export const aboutVisit = {
  label: "Visit us",
  title: "See our collection in person",
  text: "See our collection in person at our store in Visakhapatnam. You can also order online and collect from the store.",
  image: { url: "/assets/griha-pravesh.jpg", alt: "Brass kalash and a small Ganesha for a housewarming" },
};
