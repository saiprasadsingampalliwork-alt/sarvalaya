import { prisma } from "../src/lib/prisma";
import { syncProductSummary } from "../src/lib/variants";

type SeedCategory = {
  slug: string;
  name: string;
  description: string;
  imageUrl?: string;
  children: Array<{ slug: string; name: string }>;
};

// Category tree, modelled on the range a buyer expects from the main competitor.
// Products sit in a subcategory; a top-level category page shows all of its subcategories.
const categories: SeedCategory[] = [
  {
    slug: "god-idols",
    name: "God Idols",
    description: "Hand-finished murtis for your home mandir, from small brass idols to temple-size statues.",
    imageUrl: "/assets/ganesha.jpg",
    children: [
      { slug: "brass-idols", name: "Brass Idols" },
      { slug: "resin-idols", name: "Resin Idols" },
      { slug: "large-temple-idols", name: "Large & Temple Idols" },
      { slug: "car-dashboard-idols", name: "Car Dashboard Idols" },
      { slug: "eco-friendly-ganesha", name: "Eco-friendly Ganesha" },
      { slug: "idol-sets", name: "Idol Sets" },
    ],
  },
  {
    slug: "pooja-essentials",
    name: "Pooja Essentials",
    description: "Everything for the daily aarti: diyas, thalis, bells, incense and more.",
    imageUrl: "/assets/pooja-thali.jpg",
    children: [
      { slug: "diyas-lamps", name: "Diyas & Lamps" },
      { slug: "wicks-batti", name: "Wicks & Batti" },
      { slug: "pooja-thali", name: "Pooja Thali" },
      { slug: "bells-shankh", name: "Bells & Shankh" },
      { slug: "incense-dhoop", name: "Incense, Dhoop & Sambrani" },
      { slug: "havan-samagri", name: "Havan Samagri" },
      { slug: "kumkum-chandan", name: "Kumkum & Chandan" },
      { slug: "mandir-accessories", name: "Mandir Accessories" },
      { slug: "pujan-kits", name: "Pujan Kits" },
    ],
  },
  {
    slug: "jap-mala-rudraksha",
    name: "Jap Mala & Rudraksha",
    description: "Tulsi, chandan, karungali and rudraksha malas for japa, and malas to wear.",
    imageUrl: "/assets/japa-malas.jpg",
    children: [
      { slug: "jap-malas", name: "Jap Malas" },
      { slug: "rudraksha", name: "Rudraksha" },
      { slug: "neck-malas", name: "Neck Malas" },
      { slug: "bracelets-pendants", name: "Bracelets & Pendants" },
    ],
  },
  // Vastralaya is switched off for now. Uncomment (and the Devi Poshak product below) to bring it back.
  // {
  //   slug: "vastralaya",
  //   name: "Vastralaya",
  //   description: "Dresses and poshak for your deities, for daily wear and festivals.",
  //   imageUrl: "/assets/radha-krishna-set.jpg",
  //   children: [
  //     { slug: "devi-poshak", name: "Devi Poshak" },
  //     { slug: "deity-vastra", name: "Other Deity Vastra" },
  //   ],
  // },
];

// Festivals are tags: a product keeps its category and can appear under several festivals.
// TODO_CONFIRM: the client should confirm which festivals to show and in what order.
const festivals: Array<{ slug: string; name: string; imageUrl?: string }> = [
  { slug: "diwali", name: "Diwali", imageUrl: "/assets/diwali-pooja.jpg" },
  { slug: "dhanteras", name: "Dhanteras" },
  { slug: "navratri", name: "Navratri", imageUrl: "/assets/navratri.jpg" },
  { slug: "ganesh-chaturthi", name: "Ganesh Chaturthi", imageUrl: "/assets/ganesha.jpg" },
  { slug: "janmashtami", name: "Janmashtami", imageUrl: "/assets/krishna.jpg" },
  { slug: "varalakshmi-vratham", name: "Varalakshmi Vratham", imageUrl: "/assets/lakshmi.jpg" },
  { slug: "karthika-deepam", name: "Karthika Deepam", imageUrl: "/assets/brass-diyas.jpg" },
  { slug: "maha-shivratri", name: "Maha Shivratri", imageUrl: "/assets/shiva.jpg" },
  { slug: "sawan", name: "Sawan" },
  { slug: "ugadi", name: "Ugadi" },
  { slug: "makar-sankranti", name: "Makar Sankranti" },
  { slug: "vasant-panchami", name: "Vasant Panchami", imageUrl: "/assets/saraswati.jpg" },
  { slug: "ram-navami", name: "Ram Navami", imageUrl: "/assets/rama.jpg" },
  { slug: "hanuman-jayanti", name: "Hanuman Jayanti", imageUrl: "/assets/hanuman.jpg" },
  { slug: "holi", name: "Holi" },
  { slug: "raksha-bandhan", name: "Raksha Bandhan" },
  { slug: "karwa-chauth", name: "Karwa Chauth" },
];

type SeedProduct = {
  slug: string;
  name: string;
  description: string;
  category: string;
  festivals: string[];
  deity?: string;
  material?: string;
  sizeLabel?: string;
  image?: { url: string; alt: string };
};

const products: SeedProduct[] = [
  {
    slug: "lord-ganesha",
    name: "Lord Ganesha",
    description: "Brass · 8 inch",
    category: "brass-idols",
    festivals: ["ganesh-chaturthi", "diwali"],
    deity: "Ganesha",
    material: "Brass",
    sizeLabel: "8 inch",
    image: { url: "/assets/ganesha.jpg", alt: "Polished brass idol of seated Lord Ganesha" },
  },
  {
    slug: "goddess-lakshmi",
    name: "Goddess Lakshmi",
    description: "Brass · 9 inch",
    category: "brass-idols",
    festivals: ["diwali", "dhanteras", "varalakshmi-vratham"],
    deity: "Lakshmi",
    material: "Brass",
    sizeLabel: "9 inch",
    image: { url: "/assets/lakshmi.jpg", alt: "Polished brass idol of standing Goddess Lakshmi" },
  },
  {
    slug: "lord-shiva",
    name: "Lord Shiva",
    description: "Brass · 7 inch",
    category: "brass-idols",
    festivals: ["maha-shivratri", "sawan"],
    deity: "Shiva",
    material: "Brass",
    sizeLabel: "7 inch",
    image: { url: "/assets/shiva.jpg", alt: "Polished brass idol of meditating Lord Shiva" },
  },
  {
    slug: "lord-hanuman",
    name: "Lord Hanuman",
    description: "Brass · 8 inch",
    category: "brass-idols",
    festivals: ["hanuman-jayanti"],
    deity: "Hanuman",
    material: "Brass",
    sizeLabel: "8 inch",
    image: { url: "/assets/hanuman.jpg", alt: "Polished brass idol of standing Lord Hanuman" },
  },
  {
    slug: "lord-rama",
    name: "Lord Rama",
    description: "Brass · 8 inch",
    category: "brass-idols",
    festivals: ["ram-navami"],
    deity: "Rama",
    material: "Brass",
    sizeLabel: "8 inch",
    image: { url: "/assets/rama.jpg", alt: "Polished brass idol of standing Lord Rama with a bow" },
  },
  {
    slug: "lord-krishna",
    name: "Lord Krishna",
    description: "Brass · 7 inch",
    category: "brass-idols",
    festivals: ["janmashtami"],
    deity: "Krishna",
    material: "Brass",
    sizeLabel: "7 inch",
    image: { url: "/assets/krishna.jpg", alt: "Polished brass idol of Lord Krishna playing the flute" },
  },
  {
    slug: "goddess-durga",
    name: "Goddess Durga",
    description: "Brass · 8 inch",
    category: "brass-idols",
    festivals: ["navratri"],
    deity: "Durga",
    material: "Brass",
    sizeLabel: "8 inch",
    image: { url: "/assets/durga.jpg", alt: "Polished brass idol of Goddess Durga seated on a lion" },
  },
  {
    slug: "goddess-saraswati",
    name: "Goddess Saraswati",
    description: "Brass · 8 inch",
    category: "brass-idols",
    festivals: ["vasant-panchami", "navratri"],
    deity: "Saraswati",
    material: "Brass",
    sizeLabel: "8 inch",
    image: { url: "/assets/saraswati.jpg", alt: "Polished brass idol of Goddess Saraswati with a veena" },
  },
  {
    slug: "lord-venkateswara",
    name: "Lord Venkateswara",
    description: "Brass · 9 inch",
    category: "brass-idols",
    festivals: [],
    deity: "Venkateswara",
    material: "Brass",
    sizeLabel: "9 inch",
    image: { url: "/assets/venkateswara.jpg", alt: "Polished brass idol of standing Lord Venkateswara" },
  },
  {
    slug: "sai-baba",
    name: "Sai Baba",
    description: "Brass · 6 inch",
    category: "brass-idols",
    festivals: [],
    deity: "Sai Baba",
    material: "Brass",
    sizeLabel: "6 inch",
    image: { url: "/assets/sai-baba.jpg", alt: "Polished brass idol of seated Sai Baba with a raised hand" },
  },
  {
    slug: "brass-diyas",
    name: "Brass Diyas",
    description: "Set of 3",
    category: "diyas-lamps",
    festivals: ["diwali", "karthika-deepam"],
    material: "Brass",
    sizeLabel: "Set of 3",
    image: { url: "/assets/brass-diyas.jpg", alt: "Polished brass standing diyas with lotus bases" },
  },
  {
    slug: "pooja-thali-set",
    name: "Pooja Thali Set",
    description: "Brass",
    category: "pooja-thali",
    festivals: ["diwali", "raksha-bandhan", "karwa-chauth"],
    material: "Brass",
    image: { url: "/assets/pooja-thali.jpg", alt: "Brass pooja thali with a lit diya, bell, kumkum bowl, and spoon" },
  },
  {
    slug: "incense-and-dhoop",
    name: "Incense and Dhoop",
    description: "Sticks and cones",
    category: "incense-dhoop",
    festivals: [],
    sizeLabel: "Sticks and cones",
    image: { url: "/assets/incense-dhoop.jpg", alt: "Incense sticks and dhoop cones in a small brass holder" },
  },
  {
    slug: "japa-malas",
    name: "Japa Malas",
    description: "Rudraksha and tulsi",
    category: "jap-malas",
    festivals: [],
    material: "Rudraksha and tulsi",
    image: { url: "/assets/japa-malas.jpg", alt: "Rudraksha and tulsi wood japa malas coiled side by side" },
  },
  {
    slug: "brass-bell",
    name: "Brass Bell",
    description: "Brass",
    category: "bells-shankh",
    festivals: [],
    material: "Brass",
    image: { url: "/assets/brass-bell.jpg", alt: "Polished brass temple bell with an ornate handle" },
  },
  {
    slug: "ganesh-lakshmi-set",
    name: "Ganesh–Lakshmi Set",
    description: "Brass · 8 inch",
    category: "idol-sets",
    festivals: ["diwali", "dhanteras"],
    deity: "Ganesha, Lakshmi",
    material: "Brass",
    sizeLabel: "8 inch",
    image: { url: "/assets/ganesh-lakshmi-set.jpg", alt: "Brass Ganesh and Lakshmi idols on one pedestal" },
  },
  {
    slug: "complete-pooja-kit",
    name: "Complete Pooja Kit",
    description: "Brass",
    category: "pujan-kits",
    festivals: ["diwali"],
    material: "Brass",
    image: { url: "/assets/pooja-set.jpg", alt: "Brass pooja thali with a small Ganesha idol, diya, and bell" },
  },
  {
    slug: "home-mandir-starter",
    name: "Home Mandir Starter",
    description: "Wood and brass",
    category: "pujan-kits",
    festivals: [],
    deity: "Ganesha",
    material: "Wood and brass",
    image: { url: "/assets/mandir-starter.jpg", alt: "Small brass Ganesha on a wooden shrine with a diya and bell" },
  },
  {
    slug: "radha-krishna-set",
    name: "Radha–Krishna Set",
    description: "Brass · 7 inch",
    category: "idol-sets",
    festivals: ["janmashtami", "holi"],
    deity: "Radha, Krishna",
    material: "Brass",
    sizeLabel: "7 inch",
    image: { url: "/assets/radha-krishna-set.jpg", alt: "Brass Radha and Krishna idols standing together on one pedestal" },
  },
  {
    slug: "shiva-parivar-set",
    name: "Shiva Parivar Set",
    description: "Brass · 9 inch",
    category: "idol-sets",
    festivals: ["maha-shivratri"],
    deity: "Shiva",
    material: "Brass",
    sizeLabel: "9 inch",
    image: { url: "/assets/shiva-parivar-set.jpg", alt: "Brass Shiva, Parvati, and Ganesha seated together on one pedestal" },
  },
  // Vastralaya is switched off for now. Uncomment with its category above to bring it back.
  // {
  //   slug: "devi-poshak",
  //   name: "Devi Poshak",
  //   description: "Sample product · Chunri and lehenga for Mata Rani",
  //   category: "devi-poshak",
  //   festivals: ["navratri", "varalakshmi-vratham"],
  //   deity: "Durga",
  //   material: "Silk",
  // },
  {
    slug: "rudraksha-bracelet",
    name: "Rudraksha Bracelet",
    description: "Sample product · 5 mukhi beads",
    category: "bracelets-pendants",
    festivals: ["maha-shivratri", "sawan"],
    deity: "Shiva",
    material: "Rudraksha",
    image: { url: "/assets/rudraksha-bracelet.jpg", alt: "Rudraksha bead bracelet with small gold spacers between the beads" },
  },
];

const badges: Record<string, string> = {
  "lord-krishna": "NEW",
  "goddess-durga": "NEW",
  "goddess-saraswati": "BEST SELLER",
  "lord-venkateswara": "BEST SELLER",
  "sai-baba": "NEW",
};

function fakePricePaise(index: number) {
  return (index + 1) * 100;
}

async function seedCategories() {
  const ids = new Map<string, string>();

  for (const [index, category] of categories.entries()) {
    const data = {
      name: category.name,
      description: category.description,
      imageUrl: category.imageUrl ?? null,
      parentId: null,
      sortOrder: index,
      isActive: true,
    };
    const parent = await prisma.category.upsert({
      where: { slug: category.slug },
      update: data,
      create: { slug: category.slug, ...data },
    });
    ids.set(category.slug, parent.id);

    for (const [childIndex, child] of category.children.entries()) {
      const childData = { name: child.name, parentId: parent.id, sortOrder: childIndex, isActive: true };
      const saved = await prisma.category.upsert({
        where: { slug: child.slug },
        update: childData,
        create: { slug: child.slug, ...childData },
      });
      ids.set(child.slug, saved.id);
    }
  }

  return ids;
}

async function seedFestivals() {
  for (const [index, festival] of festivals.entries()) {
    const data = { name: festival.name, imageUrl: festival.imageUrl ?? null, sortOrder: index, isActive: true };
    await prisma.festival.upsert({
      where: { slug: festival.slug },
      update: data,
      create: { slug: festival.slug, ...data },
    });
  }
}

async function main() {
  const categoryIds = await seedCategories();
  await seedFestivals();

  for (const [index, product] of products.entries()) {
    const pricePaise = fakePricePaise(index);
    const categoryId = categoryIds.get(product.category);
    if (!categoryId) throw new Error(`Unknown category "${product.category}" for ${product.slug}`);

    const fields = {
      name: product.name,
      description: product.description,
      categoryId,
      deity: product.deity ?? null,
      material: product.material ?? null,
      sizeLabel: product.sizeLabel ?? null,
      pricePaise,
      mrpPaise: pricePaise + 100,
      stock: 10,
      badge: badges[product.slug] ?? null,
      isActive: true,
    };
    const festivalLinks = product.festivals.map((slug) => ({ slug }));

    const saved = await prisma.product.upsert({
      where: { slug: product.slug },
      update: { ...fields, festivals: { set: festivalLinks } },
      create: { slug: product.slug, ...fields, festivals: { connect: festivalLinks } },
    });

    // Every product sells in at least one size. Sizes the family added in the staff panel are
    // kept; a product without any gets one from the values above.
    const sizes = await prisma.productVariant.count({ where: { productId: saved.id } });
    if (sizes === 0) {
      await prisma.productVariant.create({
        data: { productId: saved.id, sizeLabel: product.sizeLabel ?? "One size", pricePaise, mrpPaise: pricePaise + 100, stock: 10 },
      });
    } else {
      await syncProductSummary(prisma, saved.id);
    }

    await prisma.productImage.deleteMany({ where: { productId: saved.id, variantId: null } });
    if (product.image) {
      await prisma.productImage.create({
        data: {
          productId: saved.id,
          url: product.image.url,
          alt: product.image.alt,
          sortOrder: 0,
        },
      });
    }
  }

  // Categories no longer in the tree above (old enum categories, or ones commented out) are hidden
  // rather than deleted, so their products and links survive if they are switched back on.
  await prisma.category.updateMany({
    where: { slug: { notIn: [...categoryIds.keys()] } },
    data: { isActive: false },
  });
  await prisma.product.updateMany({ where: { category: { isActive: false } }, data: { isActive: false } });

  console.log(
    `Seeded ${categoryIds.size} categories, ${festivals.length} festivals and ${products.length} products with placeholder prices of ₹1 to ₹${products.length}.`,
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
