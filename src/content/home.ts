/**
 * Home page banner slides (up to 3; any beyond the third are not shown). Each has its own photo,
 * small top line, heading (the `accent` words are coloured), text and buttons.
 * The first slide is the client's homepage text from the "Sarvalaya – About Us" document; the other
 * two reuse lines already on the site (the Featured Idols line and the About page's range). All three
 * photos share one scene, so the banner feels like one set. Swap in the family's own lines when they
 * send them.
 */
export type HeroSlide = {
  eyebrow: string;
  title: string;
  accent?: string;
  text: string;
  image: string;
  alt: string;
  /** Where the photo's subject is ("50% 30%"); the right side of the photo shows when unset. */
  focus?: string;
  primary: { label: string; href: string };
  secondary?: { label: string; href: string };
};

export const heroSlides: HeroSlide[] = [
  {
    eyebrow: "॥ SHREE GANESHAYA NAMAH ॥",
    title: "Bring the Divine",
    accent: "Home",
    text:
      "Sarvalaya brings you brass, copper and bronze pieces for every Telugu home: pooja sets, diyas, cookware, serveware, pelli sare items and thoughtful gifts. Part of the Rathod family business serving Vizag since 1977, trusted by 50,000+ customers, we offer real metal, clearly described, at the same price online and in our store.",
    image: "/assets/hero-banner.jpg",
    alt: "Polished brass Ganesha on a carved wooden stand beside a lit diya",
    primary: { label: "Explore Idols", href: "/shop?category=god-idols" },
    secondary: { label: "Pooja Essentials", href: "/shop?category=pooja-essentials" },
  },
  {
    eyebrow: "DIVINE PRESENCE",
    title: "Lord",
    accent: "Shiva",
    text: "Each murti is shaped, detailed and finished by hand, then blessed with care before it reaches you.",
    image: "/assets/hero-banner-2.png",
    alt: "Brass idol of a seated Lord Shiva with his trishul on a carved wooden stand, beside a lit diya and a brass pot of leaves",
    primary: { label: "Shop Shiva", href: "/shop?deity=Shiva" },
    secondary: { label: "All idols", href: "/shop?category=god-idols" },
  },
  {
    eyebrow: "FOR THE HOME MANDIR",
    title: "Lord",
    accent: "Venkateswara",
    text: "Brass pooja sets, thalis, diyas and deities for the home mandir.",
    image: "/assets/hero-banner-3.png",
    alt: "Brass idol of Lord Venkateswara in an arched frame on a carved wooden stand, with a lit diya, a bowl of red flowers and a bell",
    primary: { label: "Shop Venkateswara", href: "/shop?deity=Venkateswara" },
    secondary: { label: "Pooja Essentials", href: "/shop?category=pooja-essentials" },
  },
];

export const deities = [
  { mark: "गं", name: "Ganesha", href: "/shop?deity=Ganesha" },
  { mark: "श्री", name: "Lakshmi", href: "/shop?deity=Lakshmi" },
  { mark: "शि", name: "Shiva", href: "/shop?deity=Shiva" },
  { mark: "हं", name: "Hanuman", href: "/shop?deity=Hanuman" },
  { mark: "कृ", name: "Krishna", href: "/shop?deity=Krishna" },
  { mark: "दु", name: "Durga", href: "/shop?deity=Durga" },
  { mark: "रा", name: "Rama", href: "/shop?deity=Rama" },
  { mark: "स", name: "Saraswati", href: "/shop?deity=Saraswati" },
  { mark: "वें", name: "Venkateswara", href: "/shop?deity=Venkateswara" },
  { mark: "सै", name: "Sai Baba", href: "/shop?deity=Sai%20Baba" },
] as const;

export const occasions = [
  {
    title: "Griha Pravesh",
    text: "Welcome the divine into a new home.",
    image: "/assets/griha-pravesh.jpg",
    alt: "Brass kalash and a small Ganesha for a housewarming",
    href: "/shop?deity=Ganesha",
  },
  {
    title: "Diwali Pooja",
    text: "Lakshmi-Ganesh sets for the festival of lights.",
    image: "/assets/diwali-pooja.jpg",
    alt: "Brass Lakshmi and Ganesha with lit diyas for Diwali",
    href: "/shop?festival=diwali",
  },
  {
    title: "Wedding Gifts",
    text: "Auspicious gifts for new beginnings.",
    image: "/assets/wedding-gifts.jpg",
    alt: "Brass tray with a Lakshmi idol, diyas, and a bell",
    href: "/shop?category=idol-sets",
  },
  {
    title: "Daily Worship",
    text: "Everything for your morning aarti.",
    image: "/assets/daily-worship.jpg",
    alt: "Brass aarti thali with a lit diya, bell, and incense",
    href: "/shop?category=pooja-essentials",
  },
  {
    title: "Navratri",
    text: "Nine nights of the goddess.",
    image: "/assets/navratri.jpg",
    alt: "Brass goddess idol ringed with lit diyas and marigolds for Navratri",
    href: "/shop?festival=navratri",
  },
] as const;

export const budgets = [
  { label: "Under ₹10", href: "/shop?max=9" },
  { label: "₹10 to ₹15", href: "/shop?min=10&max=15" },
  { label: "Above ₹15", href: "/shop?min=16" },
] as const;

/**
 * Materials, each with a focus point on the shared materials photo: hovering a material zooms
 * onto that part of the photo (`x`/`y` are the centre of the material, in percent of the photo).
 * A null focus shows the whole photo.
 * TODO_CONFIRM: swap in one photo per material when the client sends them.
 */
export const materials = [
  { title: "Brass", text: "Timeless and enduring, for daily worship.", href: "/shop?material=Brass", focus: { x: 11, y: 58 } },
  { title: "Marble", text: "Serene, polished and calm.", href: "/shop?material=Marble", focus: { x: 36, y: 58 } },
  { title: "Panchdhatu", text: "Five sacred metals, traditionally revered.", href: "/shop?material=Panchdhatu", focus: { x: 63, y: 56 } },
  { title: "Wood", text: "Hand-carved warmth and detail.", href: "/shop?material=Wood%20and%20brass", focus: { x: 87, y: 56 } },
  { title: "Silver", text: "Cool and bright, for a quiet shrine.", href: "/shop?material=Silver", focus: null },
] as const;

export const guides = [
  {
    title: "How to Set Up a Home Mandir",
    text: "A clean north or east corner, a steady seat for the deities, and a diya, bell, and water pot within reach.",
  },
  {
    title: "Caring for Your Brass Idol",
    text: "Wipe with a dry cloth after aarti. Polish lightly when the shine dulls, and never soak the murti.",
  },
  {
    title: "Pooja Vidhi for Festivals",
    text: "A simple order for Diwali, Ganesh Chaturthi, and Navratri: sankalp, offerings, aarti, and prasad.",
  },
  {
    title: "Choosing an Idol for Your Home",
    text: "Match the deity, height, and material to the corner you have, then leave room for a diya in front.",
  },
  {
    title: "How to Perform a Simple Aarti",
    text: "Light the lamp, offer flowers and incense, circle the flame, then ring the bell and share prasad.",
  },
] as const;

export const voices = [
  { quote: "The Ganesha arrived packed with care, and the brass looks even warmer in the morning light.", name: "Meera Iyer, Chennai" },
  { quote: "We kept the Lakshmi–Ganesh set for Diwali. Everything for the pooja came in one box.", name: "Anil Sharma, Jaipur" },
  { quote: "The brass has weight and detail. It feels made for daily aarti, not only for display.", name: "Lakshmi Nair, Kochi" },
  { quote: "The Rama idol stands steadily on our shelf. The bow and crown are clear even from across the room.", name: "Ravi Menon, Hyderabad" },
  { quote: "We ordered the bell with the thali. Both arrived together, ready for the evening aarti.", name: "Priya Deshmukh, Pune" },
] as const;

export const faqs = [
  { question: "How long does delivery take?", answer: "Dispatched in 2 days. Metro cities in 4–6 days, and other pin codes in 6–8 days." },
  { question: "How do I care for my idol?", answer: "Dust with a soft dry cloth. A mild brass polish a few times a year is enough." },
  {
    question: "What if my idol arrives damaged?",
    answer: "Write to us within 48 hours with a photo of the packing and the idol. We replace it or refund the order.",
  },
  {
    question: "Do you take custom orders?",
    answer: "Yes. Share the deity, material, and height, and we confirm the making time before you pay.",
  },
  {
    question: "Which way should the idol face?",
    answer: "Place the deity facing east or west in a clean corner, with space in front for the lamp.",
  },
] as const;
