import type { Metadata } from "next";
import { notFound } from "next/navigation";
import NewsEditorView from "@/components/admin/views/NewsEditorView";
import { findPost } from "@/utils/news-data";

export async function generateMetadata(props: PageProps<"/admin/news/[id]">): Promise<Metadata> {
  const post = findPost((await props.params).id);
  return { title: post ? `Edit: ${post.title}` : "Post" };
}

export default async function EditPostPage(props: PageProps<"/admin/news/[id]">) {
  const post = findPost((await props.params).id);
  if (!post) notFound();
  return <NewsEditorView post={post} />;
}
