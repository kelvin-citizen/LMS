import type { NewsCategory, NewsPost, TermEvent } from "@/types/admin";
import { termEvents as siteTermEvents } from "@/utils/home-content";

// SAMPLE website news for the admin UI. These posts are invented so the editor can be designed;
// none of them should be published as-is. Term events are seeded from the real term calendar.

export const NEWS_CATEGORIES: NewsCategory[] = ["School news", "Events", "Achievements", "Digital Skills"];

/** School photos an editor can choose as a post's cover. */
export const coverOptions = [
  { src: "/media/cadet-drill-parade.jpg", label: "Drill team parade" },
  { src: "/media/graduation.jpg", label: "Graduation" },
  { src: "/media/early-years-class.jpg", label: "Early years class" },
  { src: "/media/cultural-dance.jpg", label: "Cultural dance" },
  { src: "/media/ict-lab.jpg", label: "ICT lab" },
  { src: "/media/pupil-science-book.jpg", label: "Science book" },
  { src: "/media/campus-building.jpg", label: "Campus building" },
  { src: "/media/pupil-corridor-reading.jpg", label: "Reading in the corridor" },
  { src: "/media/staff-group.jpg", label: "Staff group" },
  { src: "/media/cadet-drill-campus.jpg", label: "Drill on campus" },
];

export const newsPosts: NewsPost[] = [
  {
    id: "n1",
    title: "Pick & Act brings stories to life",
    slug: "pick-and-act-brings-stories-to-life",
    category: "Events",
    excerpt: "Learners from every level took to the stage for this term's Pick & Act, performing short pieces chosen on the day.",
    body: "Learners from every level took to the stage for this term's Pick & Act.\n\nEach class picked a theme on the morning and had a short time to prepare a performance. Parents who attended saw confident speaking, teamwork and plenty of laughter.\n\nThank you to the teachers who coached each class.",
    cover: "/media/cultural-dance.jpg",
    status: "Published",
    publishAt: "2026-11-28T09:00:00",
    author: "Mr. Isaac Annan",
    featured: true,
    updatedAt: "2026-11-28T08:40:00",
  },
  {
    id: "n2",
    title: "Quiz winners for the term",
    slug: "quiz-winners-for-the-term",
    category: "Achievements",
    excerpt: "Congratulations to the houses and classes who came out on top in this term's quiz competitions.",
    body: "Two rounds of quiz competitions took place this term, in weeks 5 and 11.\n\n[Add the winning classes or houses and the subjects covered.]",
    cover: "/media/pupil-science-book.jpg",
    status: "Published",
    publishAt: "2026-11-21T10:00:00",
    author: "Mrs. Comfort Asante",
    featured: true,
    updatedAt: "2026-11-21T09:30:00",
  },
  {
    id: "n3",
    title: "New coding sessions in the ICT lab",
    slug: "new-coding-sessions-in-the-ict-lab",
    category: "Digital Skills",
    excerpt: "Our Digital Skills programme adds beginner coding sessions for JHS learners next term.",
    body: "From next term, JHS learners can join beginner coding sessions in the ICT lab.\n\nSessions are part of our supplementary Digital Skills and Cybersecurity programme. Fees and timetables are available on request.",
    cover: "/media/ict-lab.jpg",
    status: "Scheduled",
    publishAt: "2026-12-10T08:00:00",
    author: "Mr. Samuel Lartey",
    updatedAt: "2026-12-03T15:10:00",
  },
  {
    id: "n4",
    title: "Carols Day 2026",
    slug: "carols-day-2026",
    category: "Events",
    excerpt: "Join us as the term closes with Carols Day.",
    body: "[Add the date, time and what families should know about Carols Day.]",
    cover: "/media/campus-building.jpg",
    status: "Draft",
    author: "Mr. Isaac Annan",
    updatedAt: "2026-12-04T11:20:00",
  },
];

export const termEvents: TermEvent[] = siteTermEvents.map((e, i) => ({ id: `ev${i + 1}`, ...e }));

export const findPost = (id: string) => newsPosts.find((p) => p.id === id);

export const slugify = (title: string) =>
  title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
