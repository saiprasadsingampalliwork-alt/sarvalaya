import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";

export function PageHeading({ title }: { title: string }) {
  return (
    <Container className="py-16">
      <SectionHeading as="h1" title={title} align="left" />
    </Container>
  );
}
