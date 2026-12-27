"use client"
/** Pieces of the redesigned Feed page (Codex design), each wired to real data. */
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Heart, MessageCircle, Send, MoreHorizontal, Check, Flag, Link as LinkIcon, Plus, ArrowUpRight, Sparkles, Eye, X } from "lucide-react"
import { trpc } from "@/components/providers"
import MentionText from "@/components/MentionText"
import StoryViewer from "@/components/StoryViewer"
import { useShell, Avatar, opensOnTop } from "./RedesignShell"
import LikeableArtwork from "./LikeableArtwork"
import { timeAgo } from "@/lib/time-ago"
import GalleryPaintDrips from "./GalleryPaintDrips"
import AdCard, { useAds } from "./AdCard"
import { SnowBurst } from "./SeasonalDecorations"

export type FeedPostData = {
  id: string
  image: string
  title: string | null
  description: string | null
  isAiGenerated: boolean
  createdAt: Date
  isFollowing: boolean
  isOwnPost: boolean
  likedByMe: boolean
  viewerHasReported: boolean
  _count: { likes: number; comments: number }
  user: { id: string; username: string | null; name: string | null; image: string | null }
}

/**
 * Christmas: a closable greeting at the top of the feed inviting people to share holiday art.
 * Closing it is remembered on this device for the rest of the year.
 */
export function HolidayBanner() {
  const { theme, showDecorations } = useShell()
  const storageKey = `gallery-holiday-banner-${new Date().getFullYear()}`
  const [closed, setClosed] = useState(true) // start hidden; the browser decides after mount
  useEffect(() => {
    try { setClosed(localStorage.getItem(storageKey) === "closed") } catch { setClosed(false) }
  }, [storageKey])
  if (closed || !showDecorations || theme.decorations !== "christmas") return null
  const close = () => {
    setClosed(true)
    try { localStorage.setItem(storageKey, "closed") } catch {}
  }
  return (
    <div className="gx-holiday-banner" role="note">
      <span>Happy holidays from Gallery. Made something for the season? Share it with <b>#holidayart</b>.</span>
      <button onClick={close} aria-label="Close holiday message"><X size={16} /></button>
    </div>
  )
}

/** The stories row: yours first, then the people you follow. */
export function StoriesPanel() {
  const { me, openCreate } = useShell()
  const utils = trpc.useUtils()
  const { data: groups = [] } = trpc.story.getFeed.useQuery(undefined, { enabled: !!me })
  const [viewing, setViewing] = useState<(typeof groups)[number] | null>(null)
  const haveOwn = groups.some((group) => group.username === me?.username)

  return (
    <section className="stories-panel panel">
      <h2>Stories</h2>
      <div className="stories-track">
        {me && !haveOwn && (
          <button className="story your-story" onClick={() => openCreate("Story")}>
            <span className="story-ring"><Avatar src={me.image} name={me.name} className="" /><i><Plus size={14} /></i></span>
            <span>Your Story</span>
          </button>
        )}
        {groups.map((group) => {
          const isMe = group.userId === me?.username || group.username === me?.username
          const hasStory = group.stories.length > 0
          const label = isMe ? "Your Story" : (group.username ?? group.name ?? "Artist")
          return (
            <button key={group.userId} className={`story ${isMe ? "your-story" : ""}`} onClick={() => (hasStory ? setViewing(group) : openCreate("Story"))}>
              <span className="story-ring">
                <Avatar src={group.image} name={group.name ?? group.username ?? "?"} className="" />
                {isMe && !hasStory && <i><Plus size={14} /></i>}
              </span>
              <span>{label}</span>
            </button>
          )
        })}
      </div>
      {viewing && <StoryViewer user={viewing} own={!!me && viewing.username === me.username} onClose={() => { setViewing(null); utils.story.getFeed.invalidate() }} />}
    </section>
  )
}

/** One post card. Likes are handled by the page (optimistic); follow/report/link/comments here. */
export function FeedPost({ post, onLike, onOpen, onReport }: {
  post: FeedPostData
  onLike: () => void
  onOpen: (focusComment?: boolean) => void
  onReport: () => void
}) {
  const { toast, theme, showDecorations } = useShell()
  // Christmas: liking a post pops a few snowflakes out of the heart (new key = replay).
  const [snowBurstKey, setSnowBurstKey] = useState(0)
  const likeWithSnow = () => {
    if (!post.likedByMe && showDecorations && theme.decorations === "christmas") setSnowBurstKey((k) => k + 1)
    onLike()
  }
  const [following, setFollowing] = useState(post.isFollowing)
  const [menuOpen, setMenuOpen] = useState(false)
  const follow = trpc.follow.follow.useMutation({ onSuccess: () => setFollowing(true) })
  const unfollow = trpc.follow.unfollow.useMutation({ onSuccess: () => setFollowing(false) })
  const username = post.user.username ?? ""
  const displayName = post.user.name ?? username
  const postUrl = `/@${username}/${post.id}`
  const hashtags = Array.from(new Set(post.description?.match(/#[a-zA-Z0-9_]+/g) ?? [])).slice(0, 5)

  function copyLink() {
    navigator.clipboard?.writeText(`${location.origin}${postUrl}`)
    toast("Post link copied")
    setMenuOpen(false)
  }

  return (
    <article className="feed-post panel">
      <div className="post-header">
        <Link href={`/@${username}`}><Avatar src={post.user.image} name={displayName} /></Link>
        <div className="post-author">
          <Link href={`/@${username}`}><strong>{displayName}</strong></Link>
          <span><i>@{username}</i><b>·</b><time dateTime={new Date(post.createdAt).toISOString()}>{timeAgo(post.createdAt)}</time></span>
        </div>
        {!post.isOwnPost && (
          <button className="follow-text" disabled={follow.isPending || unfollow.isPending} onClick={() => (following ? unfollow : follow).mutate({ username })}>
            {following ? <><Check size={13} /> Following</> : "+ Follow"}
          </button>
        )}
        <div className="menu-wrap">
          <button className="icon-button" aria-label={`More options for ${displayName}'s post`} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><MoreHorizontal size={20} /></button>
          {menuOpen && <>
            <button className="menu-dismiss" aria-label="Close post menu" onClick={() => setMenuOpen(false)} />
            <div className="post-menu">
              <Link href={postUrl} onClick={(e) => opensOnTop(e, () => { setMenuOpen(false); onOpen() })}><Eye size={14} />View post</Link>
              <button onClick={copyLink}><LinkIcon size={14} />Copy link</button>
              {!post.isOwnPost && (post.viewerHasReported
                ? <button disabled><Flag size={14} />Reported</button>
                : <button onClick={() => { setMenuOpen(false); onReport() }}><Flag size={14} />Report post</button>)}
            </div>
          </>}
        </div>
      </div>
      <div className="artwork-wrap">
        <Link href={postUrl} onClick={(e) => { if (e.detail === 0) opensOnTop(e, () => onOpen()); else if (!e.metaKey && !e.ctrlKey && !e.shiftKey) e.preventDefault() }}>
          <LikeableArtwork src={post.image} alt={post.title ?? post.description ?? `Artwork by ${displayName}`} onTap={() => onOpen()} onDoubleTap={() => { if (!post.likedByMe) likeWithSnow() }} />
        </Link>
        <span className="artwork-label">{post.title}{post.isAiGenerated && <span>AI-GENERATED</span>}</span>
      </div>
      {post.description && <p className="post-caption"><MentionText text={post.description} /></p>}
      <div className="post-actions">
        <button className={post.likedByMe ? "is-liked" : ""} aria-label={post.likedByMe ? "Unlike post" : "Like post"} aria-pressed={post.likedByMe} onClick={likeWithSnow} style={{ position: "relative" }}>
          <Heart size={20} fill={post.likedByMe ? "currentColor" : "none"} />
          {snowBurstKey > 0 && <SnowBurst key={snowBurstKey} />}{post._count.likes.toLocaleString()}
        </button>
        <button aria-label="Comments" onClick={() => onOpen(true)}><MessageCircle size={20} />{post._count.comments}</button>
        <button aria-label="Share post" onClick={copyLink}><Send size={19} /><span className="share-label">Share</span></button>
      </div>
      {hashtags.length > 0 && (
        <div className="tags">{hashtags.map((tag) => <Link key={tag} href={`/search?q=${encodeURIComponent(tag)}`}>{tag}</Link>)}</div>
      )}
    </article>
  )
}

/** Stands in for a post while the feed loads. */
export function FeedPostSkeleton() {
  return (
    <div className="feed-post panel" aria-hidden="true">
      <div className="post-header"><span className="pv-skeleton pv-skeleton-avatar" /><span className="pv-skeleton pv-skeleton-line" /></div>
      <div className="pv-skeleton pv-skeleton-art" style={{ width: "100%" }} />
      <div className="post-actions"><span className="pv-skeleton pv-skeleton-line" /></div>
    </div>
  )
}

/** Right column: suggested artists, trending tags, and the "Anyone can be an artist" card. */
export function FeedRightRail() {
  const { theme, openCreate } = useShell()
  const [showAll, setShowAll] = useState(false)
  const { data: suggested } = trpc.discovery.risingStars.useQuery({ limit: showAll ? 8 : 3, excludeFollowed: true })
  const { data: trending } = trpc.discovery.trendingTags.useQuery({ limit: 5 })
  const sidebarAd = useAds("SIDEBAR")[0]
  // Hiding this column is remembered on this device. Phones have no side column, so there it never applies.
  const railRef = useRef<HTMLElement>(null)
  const [hidden, setHidden] = useState(false)
  useEffect(() => { try { setHidden(localStorage.getItem("gx.rightRail") === "hidden" && !matchMedia("(max-width: 800px)").matches) } catch {} }, [])
  useEffect(() => {
    const root = railRef.current?.closest(".gx")
    root?.classList.toggle("rail-hidden", hidden)
    return () => root?.classList.remove("rail-hidden")
  }, [hidden])
  const changeHidden = (next: boolean) => {
    setHidden(next)
    try { localStorage.setItem("gx.rightRail", next ? "hidden" : "open") } catch {}
  }

  if (hidden) {
    return (
      <aside ref={railRef} className="right-rail gx-rail-hidden">
        <button className="gx-show-rail" onClick={() => changeHidden(false)}>Show suggestions</button>
      </aside>
    )
  }

  return (
    <aside ref={railRef} className="right-rail">
      <section className="suggested">
        <div className="section-heading"><h2>Suggested for you</h2><button onClick={() => setShowAll(!showAll)}>{showAll ? "Show less" : "See All"}</button></div>
        {suggested?.items.map((artist) => <SuggestedArtist key={artist.id} artist={artist} />)}
      </section>
      <section className="trending">
        <div className="section-heading"><h2><Sparkles size={16} /> Trending now</h2><span className="eyebrow">THIS MONTH</span></div>
        {trending?.items.slice(0, 5).map((item, index) => (
          <Link className="trend-row" key={item.tag} href={`/search?q=${encodeURIComponent("#" + item.tag)}`}>
            <span className="trend-number">0{index + 1}</span><strong>#{item.tag}</strong>
            <span>{item.count}<ArrowUpRight size={11} /></span>
          </Link>
        ))}
      </section>
      {sidebarAd && <AdCard ad={sidebarAd} />}
      <section className="promo panel">
        <GalleryPaintDrips theme={theme} small />
        <p>Anyone<br />can be<br /><em>an artist.</em></p>
        <button className="gradient-button" onClick={() => openCreate()}>Create Something<ArrowUpRight size={16} /></button>
      </section>
      <footer>
        <Link href="/terms">Terms</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/dmca">DMCA</Link><span className="gx-hide-rail"> · <button onClick={() => changeHidden(true)}>Hide sidebar</button></span>
        <br /><span>© 2026 Gallery</span>
      </footer>
    </aside>
  )
}

function SuggestedArtist({ artist }: { artist: { username: string | null; name: string | null; image: string | null; followerCount: number } }) {
  const [following, setFollowing] = useState(false)
  const follow = trpc.follow.follow.useMutation({ onSuccess: () => setFollowing(true) })
  const unfollow = trpc.follow.unfollow.useMutation({ onSuccess: () => setFollowing(false) })
  const username = artist.username ?? ""
  const name = artist.name ?? username
  return (
    <div className="artist-row">
      <Link href={`/@${username}`}><Avatar src={artist.image} name={name} /></Link>
      <Link href={`/@${username}`}><strong>{name}</strong><span>{artist.followerCount} followers</span></Link>
      <button className={`follow-button ${following ? "followed" : ""}`} disabled={follow.isPending || unfollow.isPending} onClick={() => (following ? unfollow : follow).mutate({ username })}>
        {following ? <Check size={14} /> : "Follow"}
      </button>
    </div>
  )
}
