import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import PhotoGrid from "@/components/ui/PhotoGrid";
import Section from "@/components/ui/Section";
import { SCHOOL_FULL_NAME } from "@/utils/home-content";
import { galleryPhotos, photos } from "@/utils/photos";

export const metadata: Metadata = {
  title: "Gallery",
  description: `Photographs of learning, activities and school events at ${SCHOOL_FULL_NAME}.`,
};

// Publish only photos the school has approved and has permission to share.
// Never pair pupil names with identifiable photos.
export default function GalleryPage() {
  return (
    <>
      <PageHero
        eyebrow="Gallery"
        title="A glimpse of school life"
        description="Classrooms, the ICT lab, drill parades, cultural performances and graduation day at Child Time."
        image={photos.cadetCampus.src}
        imagePosition="center 40%"
      />

      <Section className="!pt-12">
        <PhotoGrid photos={galleryPhotos} />
      </Section>
    </>
  );
}
