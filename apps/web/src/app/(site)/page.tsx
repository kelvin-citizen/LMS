import Image from "next/image";
import ButtonLink from "@/components/ui/ButtonLink";
import CtaBanner from "@/components/ui/CtaBanner";
import Hero from "@/components/ui/Hero";
import LevelCards from "@/components/ui/LevelCards";
import Reveal from "@/components/ui/Reveal";
import Section from "@/components/ui/Section";
import SectionHeading from "@/components/ui/SectionHeading";
import { COURSE_HREF, ENQUIRE_HREF, PROMISE, VISIT_HREF } from "@/utils/home-content";

export default function Home() {
  return (
    <>
      <Hero />

      <Section className="!pt-8">
        <Reveal>
          <SectionHeading
            eyebrow="Learning"
            title="Learning at every stage"
            description="From a child's first days in Crèche to preparation for the next stage after JHS."
          />
        </Reveal>
        <div className="mt-14">
          <LevelCards />
        </div>
      </Section>

      <Section tone="tint">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
          <Reveal>
            <SectionHeading
              align="left"
              eyebrow="Learning strengths"
              title="Discover our learning strengths"
              description="See how selected subjects and enhanced learning opportunities can support your child's development. Explore practical examples from our classrooms and the opportunities available at each stage."
            />
            <ButtonLink href="/learning" variant="royal" className="mt-8">
              Explore Learning
            </ButtonLink>
          </Reveal>
          <Reveal delay={120}>
            <figure>
              <div className="relative aspect-[3/2] overflow-hidden rounded-[2rem] shadow-[0_30px_60px_-30px_rgba(7,29,72,0.5)]">
                <Image
                  src="/media/early-years-class.jpg"
                  alt="A teacher guides young pupils in yellow uniforms as they write in their exercise books around a classroom table"
                  fill
                  sizes="(min-width: 1024px) 55vw, 100vw"
                  className="object-cover"
                />
              </div>
              <figcaption className="mt-3 text-sm text-slate-500">Guided writing with our youngest learners.</figcaption>
            </figure>
          </Reveal>
        </div>
      </Section>

      <Section>
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <Reveal>
            <SectionHeading
              align="left"
              eyebrow="About"
              title="Get to know Child Time"
              description={`Our promise: ${PROMISE} We nurture the whole child, intellectually, socially, emotionally and morally, in a safe and inclusive environment. Read about our vision, values and philosophy, and arrange a visit to ask the questions that matter to your family.`}
            />
            <ButtonLink href="/about" variant="royal" className="mt-8">
              About Our School
            </ButtonLink>
          </Reveal>
          <Reveal delay={120}>
            <div className="rounded-[2rem] bg-royal-900 p-8 text-white sm:p-10">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-300">Admissions</p>
              <h3 className="mt-4 font-display text-3xl font-semibold">Interested in joining Child Time?</h3>
              <p className="mt-4 text-lg leading-relaxed text-royal-100/80">
                Contact our admissions team to discuss the class of interest, entry arrangements and the next
                steps.
              </p>
              <p className="mt-5 rounded-2xl bg-gold-400/10 p-4 font-semibold text-gold-200 ring-1 ring-gold-400/40">
                Admissions for the 2026/2027 academic year are now open for all levels.
              </p>
              <ButtonLink href={ENQUIRE_HREF} className="mt-8">
                Request Admissions Information
              </ButtonLink>
            </div>
          </Reveal>
        </div>
      </Section>

      <Section tone="royal">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] ring-1 ring-white/15">
              <Image
                src="/media/ict-lab.jpg"
                alt="Students in yellow uniforms working at desktop computers in the school ICT lab"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
          </Reveal>
          <Reveal delay={120}>
            <SectionHeading
              align="left"
              tone="dark"
              eyebrow="Digital Skills and Cybersecurity"
              title="Supplementary digital skills learning"
              description="Build practical computer and IT skills and progress towards cybersecurity learning. Fee-based supplementary courses serve JHS students and working adults, with late-afternoon and evening classes. Course fees and detailed schedules are provided upon request following a discussion of your interests."
            />
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href={COURSE_HREF}>Request Course Details</ButtonLink>
              <ButtonLink href="/digital-skills" variant="outline">
                Programme Overview
              </ButtonLink>
            </div>
          </Reveal>
        </div>
      </Section>

      <section className="bg-white py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <CtaBanner
            title="Visit Child Time"
            description="Come and learn more about our school in North Legon. Send us your preferred visit date and time, and our team will contact you to confirm availability."
            href={VISIT_HREF}
            label="Request a School Visit"
          />
        </div>
      </section>
    </>
  );
}
