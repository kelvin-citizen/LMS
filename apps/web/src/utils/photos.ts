// School photographs in public/media. Width and height are the file's real pixel size,
// so layouts keep each photo's natural shape.

export interface Photo {
  src: string;
  alt: string;
  width: number;
  height: number;
}

const landscape = { width: 2400, height: 1600 };

export const photos = {
  cadetParade: {
    src: "/media/cadet-drill-parade.jpg",
    alt: "The school drill team in red and black uniforms marching in formation during a parade",
    width: 1280,
    height: 914,
  },
  graduation: {
    src: "/media/graduation.jpg",
    alt: "A smiling graduate in a maroon gown and kente stole tossing her cap in the school courtyard",
    width: 914,
    height: 1280,
  },
  earlyYears: {
    src: "/media/early-years-class.jpg",
    alt: "A teacher guides young pupils in yellow uniforms as they write in their exercise books around a classroom table",
    ...landscape,
  },
  culturalDance: {
    src: "/media/cultural-dance.jpg",
    alt: "A young pupil in a white top and colourful print skirt performing a cultural dance outdoors",
    width: 914,
    height: 1280,
  },
  cadetClose: {
    src: "/media/cadet-drill-close.jpg",
    alt: "Drill team members in red jackets and white gloves marching with ceremonial rifles",
    width: 1280,
    height: 914,
  },
  ictLab: {
    src: "/media/ict-lab.jpg",
    alt: "Students in yellow uniforms working at desktop computers in the school ICT lab",
    ...landscape,
  },
  scienceBook: {
    src: "/media/pupil-science-book.jpg",
    alt: "A primary pupil in glasses and school uniform holding a Primary Science textbook",
    width: 853,
    height: 1280,
  },
  campus: {
    src: "/media/campus-building.jpg",
    alt: "The blue and cream classroom block with its balconies and courtyard",
    ...landscape,
  },
  cadetCampus: {
    src: "/media/cadet-drill-campus.jpg",
    alt: "The drill team marching in two lines past the school building",
    width: 1280,
    height: 914,
  },
  corridorReading: {
    src: "/media/pupil-corridor-reading.jpg",
    alt: "A pupil in a yellow and blue uniform reading a magazine in a school corridor",
    width: 853,
    height: 1280,
  },
  staff: {
    src: "/media/staff-group.jpg",
    alt: "School staff standing together on the steps in matching blue print outfits",
    ...landscape,
  },
} satisfies Record<string, Photo>;

/**
 * Gallery order. The grid uses CSS columns, which fill top to bottom, so this list reads
 * column by column: each column mixes portrait and landscape shots and ends at a similar height.
 */
export const galleryPhotos: Photo[] = [
  // Column 1
  photos.cadetParade,
  photos.graduation,
  photos.earlyYears,
  photos.campus,
  // Column 2
  photos.ictLab,
  photos.scienceBook,
  photos.cadetClose,
  photos.staff,
  // Column 3
  photos.culturalDance,
  photos.cadetCampus,
  photos.corridorReading,
];
