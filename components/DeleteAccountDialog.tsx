"use client"

import { useState } from "react"
import { signOut } from "next-auth/react"
import { trpc } from "@/components/providers"
import Sheet from "@/components/Sheet"

/** Asks for the password, deletes the viewer's account and signs them out. What happens next: server/lib/account-deletion.ts. */
export default function DeleteAccountDialog({ onClose }: { onClose: () => void }) {
  const [password, setPassword] = useState("")
  const deleteAccount = trpc.user.deleteAccount.useMutation({ onSuccess: () => signOut({ callbackUrl: "/signin" }) })
  const busy = deleteAccount.isPending || deleteAccount.isSuccess

  return (
    <Sheet title="Delete your account?" onClose={onClose}>
      <p>Your profile, posts and shop are hidden right away. Sign in within 30 days to get everything back. After that it’s erased for good.</p>
      <p>Finish or cancel open commissions first.</p>
      <form onSubmit={(e) => { e.preventDefault(); if (password && !busy) deleteAccount.mutate({ password }) }}>
        <label>
          Your password
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {deleteAccount.error && <p role="alert" className="sheet-error">{deleteAccount.error.message}</p>}
        <button type="submit" className="sheet-danger" disabled={!password || busy}>{busy ? "Deleting…" : "Delete account"}</button>
      </form>
      <button onClick={onClose}>Keep my account</button>
    </Sheet>
  )
}
