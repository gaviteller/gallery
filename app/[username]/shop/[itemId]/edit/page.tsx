"use client"

import { use, useEffect } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { trpc } from "@/components/providers"
import ShopListingForm, { type ListingValues } from "@/components/ShopListingForm"

/** Lets a seller change one of their own listings. */
export default function EditListingPage({
  params,
}: {
  params: Promise<{ username: string; itemId: string }>
}) {
  const { username, itemId } = use(params)
  const displayUsername = decodeURIComponent(username).replace(/^@/, "")
  const shopUrl = `/@${displayUsername}/shop`
  const { data: session, status } = useSession()
  const router = useRouter()
  const utils = trpc.useUtils()

  const { data: listing, isLoading } = trpc.shop.getById.useQuery({ id: itemId })
  const updateListing = trpc.shop.update.useMutation()

  const isOwner = !!listing && listing.userId === session?.user?.id
  const mustLeave = status === "unauthenticated" || (status === "authenticated" && !!listing && !isOwner)

  useEffect(() => {
    if (mustLeave) router.replace(status === "unauthenticated" ? "/signin" : shopUrl)
  }, [mustLeave, status, shopUrl, router])

  if (status === "loading" || isLoading || mustLeave) return null
  if (!listing) {
    return <p className="text-center py-24" style={{ color: "rgba(255,255,255,0.6)" }}>Listing not found</p>
  }

  async function save({ image, ...values }: ListingValues) {
    // Until private file storage exists, buyers download the listing image itself.
    await updateListing.mutateAsync({ id: itemId, ...values, ...(image && { image, fileUrl: image }) })
    await utils.shop.invalidate()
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
          <h1 className="text-2xl font-bold text-white">Edit listing</h1>
        </div>

        <ShopListingForm
          initial={listing}
          submitLabel="Save changes"
          savingLabel="Saving…"
          onSave={save}
          onCancel={() => router.push(shopUrl)}
        />
      </div>
    </div>
  )
}
