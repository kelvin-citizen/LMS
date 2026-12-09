import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import ButtonLink from "@/components/ui/ButtonLink";
import Icon from "@/components/ui/Icon";
import PageHero from "@/components/ui/PageHero";
import Reveal from "@/components/ui/Reveal";
import Section from "@/components/ui/Section";
import SectionHeading from "@/components/ui/SectionHeading";
import { COURSE_HREF, SCHOOL_FULL_NAME, termCalendar, termEvents } from "@/utils/home-content";
import { newsCategoryLabel } from "@/utils/labels";
import { getNews, getUpcomingEvents } from "@/utils/site-content";
import { siteDate, siteDateRange } from "@/utils/site-dates";

export const metadata: Metadata = {
  title: "News and Events",
  description: `School updates and upcoming activities and events at ${SCHOOL_FULL_NAME}.`,
};

// Posts and events come from the admin portal (Website news, and its calendar). When the school
// system cannot be reached, the built-in term events show instead.
export default async function NewsPage() {
  const [posts, events] = await Promise.all([getNews(), getUpcomingEvents()]);
  const termList =
    events === null
      ? termEvents
      : events.map((e) => ({ date: siteDateRange(e.date, e.endDate), title: e.title, description: e.description ?? "" }));

  return (
    <>
      <PageHero
        eyebrow="News and Events"
        title="News from Child Time"
        description="Read school updates and find information about upcoming activities and events. Check each event for its date, location and participation arrangements."
      />

      <Section>
        <Reveal>
          <SectionHeading align="left" eyebrow="News" title="Latest news" />
        </Reveal>
        {posts && posts.length > 0 ? (
          <ul className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post, i) => (
              <li key={post.slug} className={post.featured && i === 0 ? "md:col-span-2 lg:col-span-3" : undefined}>
                <Reveal delay={(i % 3) * 100} className="h-full">
                  <Link
                    href={`/news/${post.slug}`}
                    className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-royal-100 transition hover:-translate-y-0.5 hover:shadow-lg hover:ring-royal-200"
                  >
                    {post.coverPath?.startsWith("/") && (
                      <div className={`relative w-full ${post.featured && i === 0 ? "aspect-[21/9]" : "aspect-[16/10]"}`}>
                        <Image
                          src={post.coverPath}
                          alt=""
                          fill
                          sizes={post.featured && i === 0 ? "(min-width: 1024px) 1200px, 100vw" : "(min-width: 1024px) 400px, (min-width: 768px) 50vw, 100vw"}
                          className="object-cover transition duration-500 group-hover:scale-105"
                        />
                      </div>
                    )}
                    <div className="flex flex-1 flex-col p-7">
                      <div className="flex flex-wrap items-center gap-3 text-sm">
                        <span className="rounded-full bg-royal-50 px-3 py-1 font-semibold text-royal-700">{newsCategoryLabel[post.category]}</span>
                        {post.publishAt && <time dateTime={post.publishAt} className="text-slate-500">{siteDate(post.publishAt)}</time>}
                      </div>
                      <h3 className="mt-5 font-display text-2xl font-semibold text-royal-900 group-hover:text-royal-700">{post.title}</h3>
                      <p className="mt-3 flex-1 leading-relaxed text-slate-600">{post.excerpt}</p>
                      <span className="mt-6 inline-flex items-center gap-2 font-semibold text-royal-700">
                        Read more
                        <Icon name="arrow-right" className="h-4 w-4 transition group-hover:translate-x-1" />
                      </span>
                    </div>
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>
        ) : (
          <Reveal delay={100}>
            <div className="mt-12 flex flex-col items-center rounded-3xl border border-dashed border-royal-200 bg-royal-50/40 px-6 py-16 text-center sm:py-20">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-royal-700 text-gold-400">
                <Icon name="file" className="h-7 w-7" />
              </span>
              <h3 className="mt-6 font-display text-2xl font-semibold text-royal-900">No posts yet</h3>
              <p className="mt-3 max-w-md leading-relaxed text-slate-600">
                School news and stories will appear here once they are published. In the meantime, see the
                upcoming term events below or get in touch with the school.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <ButtonLink href="/gallery" variant="outline">
                  Visit the Gallery
                </ButtonLink>
                <ButtonLink href="/contact">Contact the School</ButtonLink>
              </div>
            </div>
          </Reveal>
        )}
      </Section>

      <Section tone="tint">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <Reveal>
            <SectionHeading align="left" eyebrow="Events" title="Term events" />
          </Reveal>
          <Reveal delay={120}>
            <ButtonLink href="/parents#calendar" variant="outline">
              View Term Calendar
            </ButtonLink>
          </Reveal>
        </div>
        {events === null && (
          <p className="mt-4 text-slate-600">
            {termCalendar.title}, {termCalendar.range}.
          </p>
        )}
        {termList.length === 0 && <p className="mt-10 text-slate-600">No upcoming events at the moment. Please check back soon.</p>}
        <ol className="mt-10 grid gap-4 md:grid-cols-2">
          {termList.map((event, i) => (
            <li key={`${event.date}-${event.title}`}>
              <Reveal delay={(i % 2) * 100} className="flex h-full items-center gap-5 rounded-3xl bg-white p-5 ring-1 ring-royal-100">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-royal-700 text-gold-400">
                  <Icon name="calendar" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-royal-600">{event.date}</p>
                  <h3 className="font-display text-xl font-semibold text-royal-900">{event.title}</h3>
                  {event.description && <p className="text-slate-600">{event.description}</p>}
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </Section>

      <Section>
        <div className="grid items-center gap-10 lg:grid-cols-[1.4fr_1fr]">
          <Reveal>
            <SectionHeading
              align="left"
              eyebrow="Digital Skills"
              title="Programme updates"
              description="Course announcements, introductory sessions and learner projects from our supplementary Digital Skills and Cybersecurity programme. Fees and detailed timetables are available on request."
            />
          </Reveal>
          <Reveal delay={120}>
            <ButtonLink href={COURSE_HREF}>Request Course Details</ButtonLink>
          </Reveal>
        </div>
      </Section>
    </>
  );
}
