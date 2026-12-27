"use client"
/**
 * HOME FEED (Codex redesign). Layout/styling: app/redesign/feed.css (generated).
 * Data: trpc.post.getFeed — ranked once per page open (asOf), loaded 12 at a time.
 */
import "./redesign/feed.css"
import "./redesign/shell.css"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Fragment, useEffect, useRef, useState } from "react"
import { ArrowDownWideNarrow, Sparkles } from "lucide-react"
import { trpc } from "@/components/providers"
import ReportModal from "@/components/ReportModal"
import RedesignShell, { GallerySidebar, useShell } from "@/components/redesign/RedesignShell"
import { HolidayBanner, StoriesPanel, FeedPost, FeedPostSkeleton, FeedRightRail, type FeedPostData } from "@/components/redesign/FeedParts"
import { useReturnToScroll } from "@/lib/use-return-to-scroll"
import AdCard, { useAds } from "@/components/redesign/AdCard"
import { useNewPosts, updateNewPost, removeNewPost } from "@/lib/new-posts"

export default function FeedPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === "unauthenticated") router.push("/signin")
    if (status === "authenticated" && (!session.user.onboardingComplete || !session.user.username)) router.push("/onboarding")
  }, [status, session, router])

  if (status !== "authenticated") return null
  return (
    <RedesignShell wrapperClass="gx-feed">
      <div className="desktop-layout">
        <GallerySidebar />
        <FeedColumn />
        <FeedRightRail />
      </div>
    </RedesignShell>
  )
}

// Coming back to the feed within a few minutes shows the same feed, so you land where you left off.
const SNAPSHOT_LIFETIME_MS = 5 * 60 * 1000
let snapshot = 0
function currentSnapshot() {
  if (Date.now() - snapshot > SNAPSHOT_LIFETIME_MS) snapshot = Date.now()
  return snapshot
}

function FeedColumn() {
  const utils = trpc.useUtils()
  const { openPost } = useShell()
  const [reportingPostId, setReportingPostId] = useState<string | null>(null)
  const [mostLovedFirst, setMostLovedFirst] = useState(false)
  const sentinelRef = useRef<HTMLDivElement>(null)

  // Ranking is frozen to when the page opened so it doesn't reshuffle while scrolling or liking.
  const [feedSnapshotTime] = useState(currentSnapshot)
  const feedQueryInput = { asOf: feedSnapshotTime }
  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage } = trpc.post.getFeed.useInfiniteQuery(
    feedQueryInput,
    { getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined, initialCursor: 0, staleTime: Infinity, refetchOnWindowFocus: false },
  )

  // Likes update on screen instantly and roll back if the server rejects them.
  const toggleLike = trpc.interaction.toggleLike.useMutation({
    onMutate: async ({ postId }) => {
      updateNewPost(postId, (post) => ({ ...post, likedByMe: !post.likedByMe, _count: { ...post._count, likes: post._count.likes + (post.likedByMe ? -1 : 1) } }))
      await utils.post.getFeed.cancel()
      const previous = utils.post.getFeed.getInfiniteData(feedQueryInput)
      utils.post.getFeed.setInfiniteData(feedQueryInput, (old) => old && {
        ...old,
        pages: old.pages.map((page) => ({
          ...page,
          posts: page.posts.map((post) => post.id !== postId ? post : {
            ...post,
            likedByMe: !post.likedByMe,
            _count: { ...post._count, likes: post._count.likes + (post.likedByMe ? -1 : 1) },
          }),
        })),
      })
      return { previous }
    },
    onSuccess: (_result, { postId }) => utils.interaction.getPostData.invalidate({ postId }),
    onError: (_error, input, context) => {
      updateNewPost(input.postId, (post) => ({ ...post, likedByMe: !post.likedByMe, _count: { ...post._count, likes: post._count.likes + (post.likedByMe ? -1 : 1) } }))
      if (context?.previous) utils.post.getFeed.setInfiniteData(feedQueryInput, context.previous)
    },
  })

  /** Changes one post on screen, without asking the server. */
  const changePost = (postId: string, change: (post: FeedPostData) => FeedPostData) => {
    updateNewPost(postId, change)
    utils.post.getFeed.setInfiniteData(feedQueryInput, (old) => old && {
      ...old,
      pages: old.pages.map((page) => ({ ...page, posts: page.posts.map((post) => (post.id === postId ? { ...post, ...change(post as FeedPostData) } : post)) })) as typeof old.pages,
    })
  }

  const showPost = (post: FeedPostData, focusComment?: boolean) => openPost({
    id: post.id, username: post.user.username, image: post.image, focusComment,
    onLikeChange: (liked) => changePost(post.id, (p) => (p.likedByMe === liked ? p : { ...p, likedByMe: liked, _count: { ...p._count, likes: p._count.likes + (liked ? 1 : -1) } })),
    onCommentCountChange: (by) => changePost(post.id, (p) => ({ ...p, _count: { ...p._count, comments: Math.max(0, p._count.comments + by) } })),
    onDeleted: () => { removeNewPost(post.id); utils.post.getFeed.invalidate() },
  })

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel) return
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) fetchNextPage() },
      { rootMargin: "400px" },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  // Posts you just made sit on top until a reload; the ranked feed fills in below.
  const newPosts = useNewPosts()
  const newIds = new Set(newPosts.map((p) => p.id))
  const ranked = (data?.pages.flatMap((page) => page.posts) ?? []) as FeedPostData[]
  const posts = [...newPosts, ...ranked.filter((p) => !newIds.has(p.id))]
  const shownPosts = mostLovedFirst ? [...newPosts, ...posts.slice(newPosts.length).sort((a, b) => b._count.likes - a._count.likes)] : posts
  useReturnToScroll("feed", posts.length > 0)
  const feedAds = useAds("FEED")
  const adEvery = Math.max(3, feedAds[0]?.frequency ?? 8)
  // Ad goes after every `adEvery` posts. A short feed still gets one, after the 2nd post (or the last).
  const adSlots = new Map<number, number>() // post index → which ad to show before it
  if (feedAds.length) {
    if (shownPosts.length > adEvery) for (let i = adEvery, n = 0; i < shownPosts.length; i += adEvery, n++) adSlots.set(i, n % feedAds.length)
    else if (shownPosts.length) adSlots.set(Math.min(2, shownPosts.length), 0)
  }

  return (
    <main className="feed">
      <HolidayBanner />
      <StoriesPanel />
      <div className="post-stream" aria-label="Posts">
        <div className="feed-sort">
          <button style={{ marginLeft: "auto" }} onClick={() => setMostLovedFirst(!mostLovedFirst)}><ArrowDownWideNarrow size={14} />{mostLovedFirst ? "Most loved" : "For you"}</button>
        </div>
        {isLoading && [0, 1].map((i) => <FeedPostSkeleton key={i} />)}
        {error && <div className="empty panel"><h2>Couldn’t load the feed.</h2><p>{error.message}</p></div>}
        {!isLoading && !error && posts.length === 0 && (
          <div className="empty panel"><Sparkles /><h2>No artwork yet.</h2><p>Follow artists from Explore to fill your feed.</p></div>
        )}
        {shownPosts.map((post, index) => (
          <Fragment key={post.id}>
          {adSlots.has(index) && <AdCard ad={feedAds[adSlots.get(index)!]} />}
          <FeedPost
            post={post}
            onLike={() => toggleLike.mutate({ postId: post.id })}
            onOpen={(focusComment) => showPost(post, focusComment)}
            onReport={() => setReportingPostId(post.id)}
          />
          </Fragment>
        ))}
        {adSlots.has(shownPosts.length) && <AdCard ad={feedAds[adSlots.get(shownPosts.length)!]} />}
        <div ref={sentinelRef} />
        {isFetchingNextPage && <div className="end-note">Loading more…</div>}
        {!hasNextPage && posts.length > 0 && <div className="end-note">You’re all caught up.</div>}
      </div>

      {reportingPostId && (
        <ReportModal
          target={{ type: "POST", id: reportingPostId }}
          onClose={() => setReportingPostId(null)}
          onReported={() => { setReportingPostId(null); utils.post.getFeed.invalidate() }}
        />
      )}
    </main>
  )
}
