"use client"
/**
 * ONE POST, opened. The same view is used everywhere:
 *  - "overlay": over the page you were on (RedesignShell shows it when you call openPost)
 *  - "page":    the post's own address, /@username/postId
 * Computer: picture on the left, comments on the right. Phone: stacked, picture full width.
 * The picture is always shown whole, never cropped. Styling: app/redesign/motion.css (.pv-*).
 */
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { ChevronLeft, Flag, Heart, Link as LinkIcon, MessageCircle, MoreHorizontal, Pin, Send, Trash2, X } from "lucide-react"
import { trpc } from "@/components/providers"
import MentionText from "@/components/MentionText"
import DeletePostDialog from "@/components/DeletePostDialog"
import ReportModal from "@/components/ReportModal"
import LikeableArtwork from "./LikeableArtwork"
import { Avatar } from "./Avatar"
import { timeAgo } from "@/lib/time-ago"

/** Lets the page underneath keep its own numbers in step with what happens in here. */
export type PostViewEvents = {
  onLikeChange?: (liked: boolean) => void
  onCommentCountChange?: (change: number) => void
  onDeleted?: () => void
}

type Props = PostViewEvents & {
  postId: string
  mode: "overlay" | "page"
  /** Shown while the rest loads, so the picture is there straight away. */
  previewImage?: string
  focusComment?: boolean
  onClose: () => void
  toast: (message: string) => void
}

export default function PostView({ postId, mode, previewImage, focusComment, onClose, toast, onLikeChange, onCommentCountChange, onDeleted }: Props) {
  const router = useRouter()
  const utils = trpc.useUtils()
  const { data: session } = useSession()
  const inputRef = useRef<HTMLInputElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const [text, setText] = useState("")
  const [replyTo, setReplyTo] = useState<{ id: string; username: string } | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [reportingComment, setReportingComment] = useState<{ id: string; preview: string } | null>(null)
  const [reporting, setReporting] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const { data: post, error } = trpc.post.getOne.useQuery({ id: postId }, { retry: false })
  const { data: activity } = trpc.interaction.getPostData.useQuery({ postId })
  const username = post?.user.username ?? ""
  const isOwn = !!post && session?.user?.id === post.userId
  const { data: followStatus } = trpc.follow.status.useQuery({ username }, { enabled: !!username && !isOwn })

  const liked = activity?.liked ?? false
  const comments = activity?.comments ?? []
  const image = post?.image ?? previewImage
  const refreshActivity = () => utils.interaction.getPostData.invalidate({ postId })

  // The heart changes instantly and goes back if the server refuses (e.g. a block).
  const toggleLike = trpc.interaction.toggleLike.useMutation({
    onMutate: async () => {
      await utils.interaction.getPostData.cancel({ postId })
      const before = utils.interaction.getPostData.getData({ postId })
      if (before) {
        utils.interaction.getPostData.setData({ postId }, { ...before, liked: !before.liked, likeCount: before.likeCount + (before.liked ? -1 : 1) })
        onLikeChange?.(!before.liked)
      }
      return { before }
    },
    onError: (err, _input, context) => {
      if (context?.before) {
        utils.interaction.getPostData.setData({ postId }, context.before)
        onLikeChange?.(context.before.liked)
      }
      toast(err.message)
    },
  })
  const toggleCommentLike = trpc.interaction.toggleCommentLike.useMutation({ onSuccess: refreshActivity, onError: (err) => toast(err.message) })
  const addComment = trpc.interaction.addComment.useMutation({
    onSuccess: async (added) => {
      setText("")
      setReplyTo(null)
      onCommentCountChange?.(1)
      await refreshActivity()
      requestAnimationFrame(() => document.getElementById(`comment-${added.id}`)?.scrollIntoView({ block: "center", behavior: "smooth" }))
    },
  })
  const deleteComment = trpc.interaction.deleteComment.useMutation({
    onSuccess: () => { refreshActivity(); onCommentCountChange?.(-1) },
    onError: (err) => toast(err.message),
  })
  const onFollowChanged = { onSuccess: () => utils.follow.status.invalidate({ username }), onError: (err: { message: string }) => toast(err.message) }
  const follow = trpc.follow.follow.useMutation(onFollowChanged)
  const unfollow = trpc.follow.unfollow.useMutation(onFollowChanged)
  const onPinChanged = (message: string) => ({
    onSuccess: () => { utils.post.getOne.invalidate({ id: postId }); toast(message) },
    onError: (err: { message: string }) => toast(err.message),
  })
  const pin = trpc.post.pin.useMutation(onPinChanged("Pinned to your profile"))
  const unpin = trpc.post.unpin.useMutation(onPinChanged("Unpinned"))
  function afterDelete() {
    toast("Post deleted")
    if (onDeleted) onDeleted()
    else router.replace(`/@${username}`)
  }

  /** Puts the cursor in the comment box. On phones the comments sit below the picture, so go down to them too. */
  const startCommenting = () => {
    if (window.matchMedia("(max-width: 800px)").matches) bodyRef.current?.scrollIntoView({ block: "start", behavior: "smooth" })
    inputRef.current?.focus({ preventScroll: true })
  }
  const ready = !!activity
  useEffect(() => { if (focusComment && ready) startCommenting() }, [focusComment, ready])

  /** Runs `action`, or sends signed-out visitors to sign in. */
  const whenSignedIn = (action: () => void) => () => (session ? action() : router.push("/signin"))
  const like = whenSignedIn(() => { if (activity && !toggleLike.isPending) toggleLike.mutate({ postId }) })

  async function copyLink() {
    setMenuOpen(false)
    try {
      await navigator.clipboard.writeText(`${location.origin}/@${username}/${postId}`)
      toast("Link copied")
    } catch { toast("Couldn’t copy the link") }
  }

  function submitComment(event: React.FormEvent) {
    event.preventDefault()
    const comment = text.trim()
    if (comment && session && !addComment.isPending) addComment.mutate({ postId, text: comment, parentId: replyTo?.id })
  }

  if (error) {
    return (
      <div className={`pv pv-${mode} pv-missing`}>
        <p>This post isn’t available.</p>
        <button className="pv-text-button" onClick={onClose}>Go back</button>
      </div>
    )
  }

  // Inside the overlay, links replace it in the history so Back returns to the page underneath.
  const linkProps = { replace: mode === "overlay" }
  const caption = [post?.title, post?.description].filter(Boolean).join("\n")

  const renderComment = (comment: Omit<(typeof comments)[number], "replies">, parentId: string) => (
    <div className={`pv-comment ${comment.id === parentId ? "" : "is-reply"}`} key={comment.id} id={`comment-${comment.id}`}>
      <Link {...linkProps} href={`/@${comment.user.username}`}><Avatar src={comment.user.image} name={comment.user.name ?? comment.user.username ?? "?"} /></Link>
      <div className="pv-comment-body">
        <p><Link {...linkProps} href={`/@${comment.user.username}`}><strong>{comment.user.username}</strong></Link> <MentionText text={comment.text} /></p>
        <div className="pv-comment-meta">
          <span>{timeAgo(comment.createdAt)}</span>
          {comment._count.likes > 0 && <span>{comment._count.likes} {comment._count.likes === 1 ? "like" : "likes"}</span>}
          {session && <button onClick={() => { setReplyTo({ id: parentId, username: comment.user.username ?? "" }); inputRef.current?.focus() }}>Reply</button>}
          {session?.user?.username === comment.user.username && <button onClick={() => deleteComment.mutate({ id: comment.id })}>Delete</button>}
          {session && session.user?.username !== comment.user.username && <button onClick={() => setReportingComment({ id: comment.id, preview: comment.text })}>Report</button>}
        </div>
      </div>
      <button className={`pv-comment-like ${comment.likedByMe ? "is-liked" : ""}`} aria-label={comment.likedByMe ? "Unlike comment" : "Like comment"} aria-pressed={comment.likedByMe} onClick={whenSignedIn(() => toggleCommentLike.mutate({ commentId: comment.id }))}>
        <Heart size={14} fill={comment.likedByMe ? "currentColor" : "none"} />
      </button>
    </div>
  )

  return (
    <article className={`pv pv-${mode}`} aria-label={username ? `Post by ${username}` : "Post"}>
      <div className="pv-bar">
        <button onClick={onClose} aria-label="Back"><ChevronLeft size={26} /></button>
        <strong>Post</strong>
      </div>

      <header className="pv-head">
        {post ? <>
          <Link {...linkProps} href={`/@${username}`}><Avatar src={post.user.image} name={post.user.name ?? username} /></Link>
          <div className="pv-author">
            <Link {...linkProps} href={`/@${username}`}><strong>{post.user.name ?? username}</strong></Link>
            <span>@{username}</span>
          </div>
          {!isOwn && followStatus && (
            <button className={`pv-follow ${followStatus.following ? "is-following" : ""}`} disabled={follow.isPending || unfollow.isPending} onClick={whenSignedIn(() => (followStatus.following ? unfollow : follow).mutate({ username }))}>
              {followStatus.following ? "Following" : "Follow"}
            </button>
          )}
          <div className="pv-menu-wrap">
            <button className="pv-icon" aria-label="Post options" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><MoreHorizontal size={22} /></button>
            {menuOpen && <>
              <button className="pv-menu-dismiss" aria-label="Close menu" onClick={() => setMenuOpen(false)} />
              <div className="pv-menu">
                <button onClick={copyLink}><LinkIcon size={17} />Copy link</button>
                {isOwn ? <>
                  <button onClick={() => { setMenuOpen(false); (post.pinned ? unpin : pin).mutate({ id: postId }) }}><Pin size={17} />{post.pinned ? "Unpin from profile" : "Pin to profile"}</button>
                  <button className="is-danger" onClick={() => { setMenuOpen(false); setConfirmingDelete(true) }}><Trash2 size={17} />Delete post</button>
                </> : (
                  <button className="is-danger" onClick={() => { setMenuOpen(false); whenSignedIn(() => setReporting(true))() }}><Flag size={17} />Report post</button>
                )}
              </div>
            </>}
          </div>
        </> : <><span className="pv-skeleton pv-skeleton-avatar" /><span className="pv-skeleton pv-skeleton-line" /></>}
      </header>

      <div className="pv-art">
        {image
          ? <LikeableArtwork src={image} alt={caption || (username ? `Artwork by ${username}` : "Artwork")} onDoubleTap={() => { if (!liked) like() }} />
          : <div className="pv-skeleton pv-skeleton-art" />}
      </div>

      <div className="pv-actions">
        <button className={liked ? "is-liked" : ""} aria-label={liked ? "Unlike post" : "Like post"} aria-pressed={liked} onClick={like}><Heart key={String(liked)} size={25} fill={liked ? "currentColor" : "none"} /></button>
        <button aria-label="Comment" onClick={whenSignedIn(startCommenting)}><MessageCircle size={25} /></button>
        <button aria-label="Copy link to share" onClick={copyLink}><Send size={23} /></button>
        <div className="pv-counts">
          <strong>{(activity?.likeCount ?? 0).toLocaleString()} {activity?.likeCount === 1 ? "like" : "likes"}</strong>
          {post && <time dateTime={new Date(post.createdAt).toISOString()}>{timeAgo(post.createdAt)}</time>}
        </div>
      </div>

      <div className="pv-body" ref={bodyRef}>
        {post && (caption || post.isAiGenerated) && (
          <div className="pv-caption">
            {post.title && <h1>{post.title}</h1>}
            {post.description && <p><MentionText text={post.description} /></p>}
            {post.isAiGenerated && <small>AI-generated</small>}
          </div>
        )}
        {activity && comments.length === 0 && <p className="pv-none">No comments yet</p>}
        {comments.map((comment) => (
          <div key={comment.id}>
            {renderComment(comment, comment.id)}
            {comment.replies.map((reply) => renderComment(reply, comment.id))}
          </div>
        ))}
      </div>

      <form className="pv-form" onSubmit={submitComment}>
        {addComment.error && <p className="pv-error" role="alert">{addComment.error.message}</p>}
        {replyTo && <p className="pv-replying">Replying to @{replyTo.username}<button type="button" aria-label="Cancel reply" onClick={() => setReplyTo(null)}><X size={14} /></button></p>}
        <div>
          <input ref={inputRef} value={text} maxLength={500} aria-label="Add a comment" readOnly={!session} onClick={() => { if (!session) router.push("/signin") }}
            onChange={(e) => setText(e.target.value)} placeholder={session ? "Add a comment…" : "Sign in to comment"} />
          <button className="pv-text-button" type="submit" disabled={!text.trim() || addComment.isPending}>Post</button>
        </div>
      </form>

      {confirmingDelete && <DeletePostDialog postId={postId} onClose={() => setConfirmingDelete(false)} onDeleted={afterDelete} />}
      {reportingComment && <ReportModal target={{ type: "COMMENT", ...reportingComment }} onClose={() => setReportingComment(null)} onReported={() => toast("Thanks. A moderator will look at it.")} />}
      {reporting && <ReportModal target={{ type: "POST", id: postId }} onClose={() => setReporting(false)} onReported={() => { setReporting(false); toast("Thanks. Our team will take a look.") }} />}
    </article>
  )
}
