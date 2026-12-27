"use client"
/** A POST'S OWN PAGE (/@username/postId): what a shared link opens. The view itself is PostView. */
import { use } from "react"
import { useRouter } from "next/navigation"
import "@/app/redesign/feed.css"
import "@/app/redesign/shell.css"
import RedesignShell, { GallerySidebar, useShell } from "@/components/redesign/RedesignShell"
import PostView from "@/components/redesign/PostView"

export default function PostPage({ params }: { params: Promise<{ username: string; postId: string }> }) {
  const { postId } = use(params)
  return (
    <RedesignShell wrapperClass="gx-feed">
      <div className="desktop-layout post-layout">
        <GallerySidebar />
        <main className="post-main"><PostOnPage postId={postId} /></main>
      </div>
    </RedesignShell>
  )
}

function PostOnPage({ postId }: { postId: string }) {
  const router = useRouter()
  const { toast } = useShell()
  // Someone arriving from a shared link has nothing to go back to, so send them home.
  const goBack = () => (window.history.length > 1 ? router.back() : router.push("/"))
  return <PostView postId={postId} mode="page" onClose={goBack} toast={toast} />
}
