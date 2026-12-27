"use client"
/** Sends signed-in people with no birthday on file to the setup page, whichever page they open. */
import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useSession } from "next-auth/react"

/** The setup page itself, and the legal pages people may want to read before answering. */
const OPEN_PAGES = ["/onboarding", "/terms", "/privacy", "/dmca"]

export default function BirthdayGate() {
  const { data: session } = useSession()
  const pathname = usePathname()
  const router = useRouter()
  const mustAnswer = !!session?.user?.needsBirthday && !OPEN_PAGES.includes(pathname)

  useEffect(() => { if (mustAnswer) router.replace("/onboarding") }, [mustAnswer, router])
  return null
}
