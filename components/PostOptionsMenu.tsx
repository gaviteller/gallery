"use client"

import { useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { MoreVertical } from "lucide-react"
import DeletePostDialog from "@/components/DeletePostDialog"
import ReportModal from "@/components/ReportModal"

interface PostOptionsMenuProps {
  postId: string
  isOwn: boolean
  onDeleted: () => void
}

/** The three dots on a post's own page: copy link, plus Delete (own post) or Report (anyone else's). */
export default function PostOptionsMenu({ postId, isOwn, onDeleted }: PostOptionsMenuProps) {
  const { status } = useSession()
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const [dialog, setDialog] = useState<"delete" | "report" | null>(null)
  const [copied, setCopied] = useState(false)
  const [reported, setReported] = useState(false)

  function toggleMenu() {
    setCopied(false)
    setMenuOpen((open) => !open)
  }

  function openDialog(which: "delete" | "report") {
    if (status !== "authenticated") return router.push("/signin")
    setMenuOpen(false)
    setDialog(which)
  }

  async function copyLink() {
    await navigator.clipboard?.writeText(location.href)
    setCopied(true)
  }

  return (
    <div className="relative" onKeyDown={(e) => { if (e.key === "Escape") setMenuOpen(false) }}>
      <button
        aria-label="More options"
        aria-expanded={menuOpen}
        onClick={toggleMenu}
        className="flex size-11 items-center justify-center rounded-full bg-black/55 text-white"
      >
        <MoreVertical size={20} />
      </button>

      {menuOpen && (
        <>
          <button className="fixed inset-0 z-10 cursor-default" aria-label="Close menu" onClick={() => setMenuOpen(false)} />
          <div className="absolute right-0 top-12 z-20 w-48 overflow-hidden rounded-xl border border-[#433c62] bg-[#17162a] text-[15px] shadow-2xl *:block *:w-full *:px-4 *:py-3 *:text-left hover:*:bg-white/5">
            <button onClick={copyLink}>{copied ? "Link copied" : "Copy link"}</button>
            {isOwn ? (
              <button className="text-[#ff7b7b]" onClick={() => openDialog("delete")}>Delete post</button>
            ) : reported ? (
              <button disabled>Reported</button>
            ) : (
              <button className="text-[#ff7b7b]" onClick={() => openDialog("report")}>Report post</button>
            )}
          </div>
        </>
      )}

      {dialog === "delete" && <DeletePostDialog postId={postId} onClose={() => setDialog(null)} onDeleted={onDeleted} />}
      {dialog === "report" && <ReportModal postId={postId} onClose={() => setDialog(null)} onReported={() => setReported(true)} />}
    </div>
  )
}
