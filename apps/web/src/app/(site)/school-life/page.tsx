import type { Metadata } from "next";
import Image from "next/image";
import ButtonLink from "@/components/ui/ButtonLink";
import LabelledList from "@/components/ui/LabelledList";
import PageHero from "@/components/ui/PageHero";
import Reveal from "@/components/ui/Reveal";
import Section from "@/components/ui/Section";
import SectionHeading from "@/components/ui/SectionHeading";
import { SCHOOL_FULL_NAME, schoolLifeItems, VISIT_HREF } from "@/utils/home-content";
import { photos } from "@/utils/photos";

const moments = [
  { photo: photos.cadetClose, className: "sm:col-span-2" },
  { photo: photos.culturalDance, className: "" },
  { photo: photos.graduation, className: "" },
];

export const metadata: Metadata = {
  title: "School Life",
  description: `Facilities, clubs, sports, pupil welfare and services at ${SCHOOL_FULL_NAME}, North Legon.`,
};

export default function SchoolLifePage() {
  return (
    <>
      <PageHero
        eyebrow="School Life"
        title="Discover life beyond lessons"
        description="A school visit can help you understand the spaces, routines and opportunities that shape the pupil experience. Explore the facilities and activities available at Child Time and ask our team about arrangements for your child's level."
        image={photos.cadetParade.src}
        imagePosition="center 35%"
      />
      <Section>
        <LabelledList items={schoolLifeItems} />
        <Reveal className="mt-10">
          <ButtonLink href={VISIT_HREF}>Request a School Visit</ButtonLink>
        </Reveal>
      </Section>

      <Section tone="tint">
        <Reveal>
          <SectionHeading
            align="left"
            eyebrow="Beyond the classroom"
            title="Parades, performances and graduation"
            description="Our drill team, cultural dance and end-of-year celebrations give every learner a chance to take part."
          />
        </Reveal>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {moments.map(({ photo, className }, i) => (
            <Reveal key={photo.src} delay={i * 100} className={className}>
              <div className="relative h-80 overflow-hidden rounded-[1.5rem] sm:h-96">
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  sizes={className ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"}
                  className="object-cover object-[center_30%]"
                />
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-10">
          <ButtonLink href="/gallery" variant="outline">
            View the Gallery
          </ButtonLink>
        </Reveal>
      </Section>
    </>
  );
}
