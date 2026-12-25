import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ButtonLink from "@/components/ui/ButtonLink";
import PageHero from "@/components/ui/PageHero";
import Section from "@/components/ui/Section";
import { SCHOOL_FULL_NAME } from "@/utils/home-content";
import { newsCategoryLabel } from "@/utils/labels";
import { getNewsPost } from "@/utils/site-content";
import { siteDate } from "@/utils/site-dates";

export async function generateMetadata(props: PageProps<"/news/[slug]">): Promise<Metadata> {
  const post = await getNewsPost((await props.params).slug);
  if (!post) return { title: "News" };
  return { title: post.title, description: post.excerpt || `News from ${SCHOOL_FULL_NAME}.` };
}

// One post from Admin › Website news. The body is plain text; a blank line starts a new paragraph
// (the same rule as the editor's preview).
export default async function NewsPostPage(props: PageProps<"/news/[slug]">) {
  const post = await getNewsPost((await props.params).slug);
  if (!post) notFound();
  const paragraphs = post.body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

  return (
    <>
      <PageHero
        eyebrow={newsCategoryLabel[post.category]}
        title={post.title}
        description={post.excerpt}
        image={post.coverPath?.startsWith("/") ? post.coverPath : undefined}
        imagePosition="center"
      />

      <Section>
        <article className="mx-auto max-w-3xl">
          <p className="text-sm text-slate-500">
            {post.publishAt && <time dateTime={post.publishAt}>{siteDate(post.publishAt)}</time>}
            {post.publishAt && post.author && " · "}
            {post.author}
          </p>
          <div className="mt-8 space-y-5 text-lg leading-relaxed text-slate-700">
            {paragraphs.map((p, i) => (
              <p key={i} className="whitespace-pre-line">
                {p}
              </p>
            ))}
          </div>
          <div className="mt-12 border-t border-royal-100 pt-8">
            <ButtonLink href="/news" variant="outline">
              All news
            </ButtonLink>
          </div>
        </article>
      </Section>
    </>
  );
}
