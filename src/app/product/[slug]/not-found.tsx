import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";

export default function ProductNotFound() {
  return (
    <Container className="py-16">
      <SectionHeading as="h1" align="left" title="This piece is not in the shop" />
      <p className="mt-4 max-w-lg leading-relaxed text-cream">The link may be old, or this piece is no longer offered.</p>
      <Button href="/shop" className="mt-8">
        Back to the shop
      </Button>
    </Container>
  );
}
