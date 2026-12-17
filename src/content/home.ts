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

/**
 * Shop by Category tiles (the grid after the hero). TODO_CONFIRM: names follow the shop's
 * categories; the short lines and photo choices are ours, until the client confirms or sends photos.
 */
export const categoryTiles = [
  { name: "Brass Idols", line: "Hand-finished murtis", image: "/assets/ganesha.jpg", alt: "Polished brass idol of seated Lord Ganesha", href: "/shop?category=brass-idols" },
  { name: "Idol Sets", line: "Families of deities", image: "/assets/shiva-parivar-set.jpg", alt: "Brass Shiva Parivar idol set", href: "/shop?category=idol-sets" },
  { name: "Temple Idols", line: "For large mandirs", image: "/assets/venkateswara.jpg", alt: "Brass idol of Lord Venkateswara in an arched frame", href: "/shop?category=large-temple-idols" },
  { name: "Krishna Idols", line: "Bal Gopal to Radha Krishna", image: "/assets/krishna.jpg", alt: "Brass idol of Lord Krishna playing the flute", href: "/shop?deity=Krishna" },
  { name: "Diyas & Lamps", line: "For every aarti", image: "/assets/brass-diyas.jpg", alt: "Polished brass standing diyas with lotus bases", href: "/shop?category=diyas-lamps" },
  { name: "Pooja Thali", line: "Complete aarti plates", image: "/assets/pooja-thali.jpg", alt: "Brass pooja thali with a diya, bell and kumkum bowls", href: "/shop?category=pooja-thali" },
  { name: "Bells & Shankh", line: "Sacred sounds", image: "/assets/brass-bell.jpg", alt: "Polished brass temple bell with an ornate handle", href: "/shop?category=bells-shankh" },
  { name: "Incense & Dhoop", line: "Agarbatti and sambrani", image: "/assets/incense-dhoop.jpg", alt: "Incense sticks and dhoop cones in a brass holder", href: "/shop?category=incense-dhoop" },
  { name: "Pujan Kits", line: "Everything for a pooja", image: "/assets/pooja-set.jpg", alt: "Brass pooja set with a kalash, diya and bowls", href: "/shop?category=pujan-kits" },
  { name: "Mandir Accessories", line: "Shrine essentials", image: "/assets/mandir-starter.jpg", alt: "Small brass Ganesha on a wooden shrine with a diya and bell", href: "/shop?category=mandir-accessories" },
  { name: "Jap Malas", line: "Tulsi, sandal and more", image: "/assets/japa-malas.jpg", alt: "Wooden and rudraksha jap malas", href: "/shop?category=jap-malas" },
  { name: "Bracelets & Pendants", line: "Rudraksha you can wear", image: "/assets/rudraksha-bracelet.jpg", alt: "Rudraksha bead bracelet", href: "/shop?category=bracelets-pendants" },
] as const;

/**
 * Offers & Deals cards under the hero. In the big line, {price} becomes the lowest price among the
 * pieces the card opens and {off} the biggest saving on them (from each piece's MRP), so the
 * figures always match the shop. TODO_CONFIRM: which offers to lead with, and the wording.
 */
export const offerCards = [
  { headline: "Up to {off} off", name: "Brass Idols", note: "Free pooja kumkum with every idol", image: "/assets/ganesha.jpg", alt: "Polished brass idol of seated Lord Ganesha", href: "/shop?category=brass-idols" },
  { headline: "Starting {price}", name: "Idol Sets", note: "", image: "/assets/shiva-parivar-set.jpg", alt: "Brass Shiva Parivar idol set", href: "/shop?category=idol-sets" },
  { headline: "Up to {off} off", name: "Diyas & Lamps", note: "", image: "/assets/brass-diyas.jpg", alt: "Polished brass standing diyas with lotus bases", href: "/shop?category=diyas-lamps" },
  { headline: "Starting {price}", name: "Pooja Thali", note: "", image: "/assets/pooja-thali.jpg", alt: "Brass pooja thali with a diya, bell and kumkum bowls", href: "/shop?category=pooja-thali" },
  { headline: "Starting {price}", name: "Pujan Kits", note: "", image: "/assets/pooja-set.jpg", alt: "Brass pooja set with a kalash, diya and bowls", href: "/shop?category=pujan-kits" },
  { headline: "Starting {price}", name: "Jap Malas", note: "", image: "/assets/japa-malas.jpg", alt: "Wooden and rudraksha jap malas", href: "/shop?category=jap-malas" },
] as const;

/**
 * Shop by Festival circles on the home page, in the Festivals list's order. Festivals with no photo
 * yet show a gold emblem. TODO_CONFIRM: photos for Dhanteras, Sawan, Ugadi, Makar Sankranti, Holi,
 * Raksha Bandhan and Karwa Chauth.
 */
export const festivalCircles = [
  { title: "Diwali", text: "", image: "/assets/diwali-pooja.jpg", alt: "Brass Lakshmi and Ganesha with lit diyas for Diwali", href: "/shop?festival=diwali" },
  { title: "Dhanteras", text: "", image: "", alt: "", href: "/shop?festival=dhanteras" },
  { title: "Navratri", text: "", image: "/assets/navratri.jpg", alt: "Brass goddess idol on a lotus base, ringed by lit diyas and marigolds", href: "/shop?festival=navratri" },
  { title: "Ganesh Chaturthi", text: "", image: "/assets/ganesha.jpg", alt: "Polished brass idol of seated Lord Ganesha", href: "/shop?festival=ganesh-chaturthi" },
  { title: "Janmashtami", text: "", image: "/assets/krishna.jpg", alt: "Brass idol of Lord Krishna playing the flute", href: "/shop?festival=janmashtami" },
  { title: "Varalakshmi Vratham", text: "", image: "/assets/lakshmi.jpg", alt: "Polished brass idol of standing Goddess Lakshmi", href: "/shop?festival=varalakshmi-vratham" },
  { title: "Karthika Deepam", text: "", image: "/assets/brass-diyas.jpg", alt: "Polished brass standing diyas with lotus bases", href: "/shop?festival=karthika-deepam" },
  { title: "Maha Shivratri", text: "", image: "/assets/shiva.jpg", alt: "Polished brass idol of meditating Lord Shiva", href: "/shop?festival=maha-shivratri" },
  { title: "Sawan", text: "", image: "", alt: "", href: "/shop?festival=sawan" },
  { title: "Ugadi", text: "", image: "", alt: "", href: "/shop?festival=ugadi" },
  { title: "Makar Sankranti", text: "", image: "", alt: "", href: "/shop?festival=makar-sankranti" },
  { title: "Vasant Panchami", text: "", image: "/assets/saraswati.jpg", alt: "Polished brass idol of Goddess Saraswati with a veena", href: "/shop?festival=vasant-panchami" },
  { title: "Ram Navami", text: "", image: "/assets/rama.jpg", alt: "Polished brass idol of standing Lord Rama with a bow", href: "/shop?festival=ram-navami" },
  { title: "Hanuman Jayanti", text: "", image: "/assets/hanuman.jpg", alt: "Polished brass idol of standing Lord Hanuman", href: "/shop?festival=hanuman-jayanti" },
  { title: "Holi", text: "", image: "", alt: "", href: "/shop?festival=holi" },
  { title: "Raksha Bandhan", text: "", image: "", alt: "", href: "/shop?festival=raksha-bandhan" },
  { title: "Karwa Chauth", text: "", image: "", alt: "", href: "/shop?festival=karwa-chauth" },
] as const;

/** Shop by Occasion tiles: no longer on the home page (Shop by Festival took their place); kept for reuse. */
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
