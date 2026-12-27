"use client"

import { use } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { trpc } from "@/components/providers"
import ShopListingForm, { type ListingValues } from "@/components/ShopListingForm"

export default function NewListingPage({
  params,
}: {
  params: Promise<{ username: string }>
}) {
  const { username } = use(params)
  // The address can arrive encoded ("%40name"), so decode it before removing the "@".
  const displayUsername = decodeURIComponent(username).replace(/^@/, "")
  const shopUrl = `/@${displayUsername}/shop`
  const { data: session, status } = useSession()
  const router = useRouter()
  const createListing = trpc.shop.create.useMutation()

  if (
    status === "authenticated" &&
    session.user?.username?.toLowerCase() !== displayUsername.toLowerCase()
  ) {
    router.replace(shopUrl)
    return null
  }
  if (status === "unauthenticated") {
    router.replace("/signin")
    return null
  }
  if (status === "loading") return null

  async function publish({ image = "", ...values }: ListingValues) {
    // Until private file storage exists, buyers download the listing image itself.
    await createListing.mutateAsync({ ...values, image, fileUrl: image })
    router.push(shopUrl)
  }

  return (
    <div className="min-h-screen pb-24 md:pl-16" style={{ background: "var(--bg)" }}>
      <div className="max-w-xl mx-auto px-4 py-8">
        <div className="mb-6">
          <button
            onClick={() => router.back()}
            className="text-sm mb-2 transition-colors"
            style={{ color: "rgba(255,255,255,0.4)" }}
          >
            ← Back
          </button>
          <h1 className="text-2xl font-bold text-white">New listing</h1>
        </div>

        <ShopListingForm submitLabel="Publish listing" savingLabel="Publishing…" onSave={publish} />
      </div>
    </div>
  )
}
