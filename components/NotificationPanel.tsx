"use client"

import { useEffect } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { trpc } from "@/components/providers"
import { notificationText as textFor, notificationLink as linkFor } from "@/lib/notification-text"
import Avatar from "@/components/Avatar"

/** Dropdown list of the viewer's notifications. Opening it marks them all read. */
export function NotificationPanel({ onClose }: { onClose: () => void }) {
  const { data: notifications } = trpc.notification.getAll.useQuery()
  const { data: session } = useSession()
  const markAllRead = trpc.notification.markAllRead.useMutation()
  const utils = trpc.useUtils()
  const router = useRouter()

  useEffect(() => {
    markAllRead.mutate(undefined, { onSuccess: () => utils.notification.unreadCount.invalidate() })
    // This panel intentionally marks the current notification list read when opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="gallery-shell-notification-panel">
      <div className="gallery-shell-notification-head"><strong>Notifications</strong><button onClick={onClose}>×</button></div>
      <div className="gallery-shell-notification-list">
        {!notifications?.length ? <p>No notifications yet</p> : notifications.map(n => {
          const link = linkFor(n, session?.user?.username)
          return (
            <button key={n.id} className={!n.read ? "is-unread" : ""} onClick={() => { onClose(); if (link) router.push(link) }}>
              {n.fromUser ? <Avatar src={n.fromUser.image} name={n.fromUser.name} username={n.fromUser.username} size={34} /> : <span className="gallery-system-avatar">G</span>}
              <span><b>{n.fromUser ? `@${n.fromUser.username}` : "Gallery"}</b> {textFor(n)}</span>
            </button>
          )
        })}
      </div>
      <Link className="gallery-shell-notification-all" href="/notifications" onClick={onClose}>See all notifications</Link>
    </div>
  )
}
