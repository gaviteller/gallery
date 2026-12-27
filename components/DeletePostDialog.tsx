"use client"

import { trpc } from "@/components/providers"
import Sheet from "@/components/Sheet"

/** Asks before deleting one of the viewer's own posts, then deletes it. */
export default function DeletePostDialog({ postId, onClose, onDeleted }: { postId: string; onClose: () => void; onDeleted: () => void }) {
  const deletePost = trpc.post.delete.useMutation({ onSuccess: onDeleted })

  return (
    <Sheet title="Delete this post?" onClose={onClose}>
      <p>Its likes and comments go too. You can’t undo this.</p>
      {deletePost.error && <p role="alert" className="sheet-error">{deletePost.error.message}</p>}
      <button className="sheet-danger" disabled={deletePost.isPending} onClick={() => deletePost.mutate({ id: postId })}>
        {deletePost.isPending ? "Deleting…" : "Delete post"}
      </button>
      <button onClick={onClose}>Keep it</button>
    </Sheet>
  )
}
