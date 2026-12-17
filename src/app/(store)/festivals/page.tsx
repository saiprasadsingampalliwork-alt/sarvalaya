import type { Metadata } from "next";
import Image from "next/image";
import { focusStyle } from "@/lib/photo-guides";
import Link from "next/link";
import { Suspense } from "react";
import { LogoLoader } from "@/components/logo-loader";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { FestivalEmblem } from "@/components/festival-emblem";
import { getFestivals } from "@/lib/catalog";
import { festivalHref } from "@/lib/shop-params";

export const metadata: Metadata = { title: "Festivals" };

const grid = "mt-10 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 min-[720px]:grid-cols-3 min-[1100px]:grid-cols-4 min-[1400px]:grid-cols-5";

export default function FestivalsPage() {
  return (
    <Container className="py-10 sm:py-16">
      <SectionHeading as="h1" title="Festivals" align="left" />
      <Suspense fallback={<LogoLoader label="Loading festivals" />}>
        <FestivalGrid />
      </Suspense>
    </Container>
  );
}

async function FestivalGrid() {
  const festivals = await getFestivals();

  if (festivals.length === 0) {
    return <p className="mt-8 text-cream">Festival collections are coming soon.</p>;
  }

  return (
    <ul className={grid}>
      {festivals.map((festival) => (
        <li key={festival.slug}>
          <Link
            href={festivalHref(festival.slug)}
            className="relative flex min-h-48 flex-col justify-end overflow-hidden rounded-[4px] border border-gold bg-band pb-5 text-center"
          >
            {festival.imageUrl ? (
              <span className="absolute inset-0">
                <Image src={festival.imageUrl} alt="" fill className="object-cover" style={focusStyle(festival.imageFocus)} sizes="(max-width: 480px) 100vw, 280px" />
              </span>
            ) : (
              <FestivalEmblem className="items-start pt-5" boxClassName="h-[58%]" iconClassName="size-[40%]" />
            )}
            <span className="absolute inset-0 bg-gradient-to-b from-ground/5 from-30% to-ground/85" aria-hidden="true" />
            <span className="relative px-4 font-serif text-2xl font-bold text-cream">{festival.name}</span>
            {festival.description ? <span className="relative mt-1 px-4 text-sm text-cream">{festival.description}</span> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
