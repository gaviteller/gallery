import { redirect } from "next/navigation"

/** Old hashtag links open the search page, which shows the same posts. */
export default async function HashtagPage({ params }: { params: Promise<{ tag: string }> }) {
  const { tag } = await params
  redirect(`/search?q=${encodeURIComponent("#" + decodeURIComponent(tag).toLowerCase().replace(/^#/, ""))}`)
}
