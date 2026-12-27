"use client"

import { useState } from "react"
import { uploadImage } from "@/lib/upload"

const MIN_PRICE = 0.99
const MAX_TAGS = 10

const inputClass =
  "w-full px-3 py-2.5 rounded-xl text-sm text-white placeholder-white/30 outline-none focus:ring-1 focus:ring-purple-500"
const inputStyle = {
  background: "var(--surface)",
  border: "1px solid rgba(255,255,255,0.08)",
}

export interface ListingValues {
  /** Set only when the seller picked a new image. */
  image?: string
  title: string
  description: string
  price: number
  tags: string[]
}

interface ShopListingFormProps {
  /** The listing being edited. Leave out to create a new one. */
  initial?: { image: string; title: string; description: string | null; price: number; tags: string[] }
  submitLabel: string
  savingLabel: string
  /** Saves the listing. Anything it throws is shown under the form. */
  onSave: (values: ListingValues) => Promise<void>
  /** Adds a Cancel button when given. */
  onCancel?: () => void
}

/** The form behind both "New listing" and "Edit listing". */
export default function ShopListingForm({ initial, submitLabel, savingLabel, onSave, onCancel }: ShopListingFormProps) {
  const [title, setTitle] = useState(initial?.title ?? "")
  const [description, setDescription] = useState(initial?.description ?? "")
  const [price, setPrice] = useState(initial ? initial.price.toFixed(2) : "")
  const [tags, setTags] = useState(initial?.tags.join(", ") ?? "")
  const [newImage, setNewImage] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  const shownImage = newImage ?? initial?.image

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setNewImage(reader.result as string)
    reader.readAsDataURL(file)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!shownImage) return setError("Please upload an image.")

    const priceNumber = parseFloat(price)
    if (isNaN(priceNumber) || priceNumber < MIN_PRICE) return setError(`Price must be at least $${MIN_PRICE}.`)

    setSaving(true)
    setError("")
    try {
      await onSave({
        image: newImage ? await uploadImage(newImage, "shop-previews") : undefined,
        title,
        description,
        price: priceNumber,
        tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, MAX_TAGS),
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.")
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {/* Image */}
      <div>
        <label htmlFor="listing-image" className="block text-sm font-medium mb-1.5" style={{ color: "rgba(255,255,255,0.7)" }}>
          {initial ? "Change image" : "Image *"}
        </label>
        <input
          id="listing-image"
          type="file"
          accept="image/*"
          onChange={handleImageChange}
          required={!initial}
          className="w-full text-sm text-white/50 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-white/10 file:text-white/70 hover:file:bg-white/15"
        />
        {shownImage && (
          <img
            src={shownImage}
            alt="Preview"
            className="mt-2 rounded-xl object-cover"
            style={{ maxHeight: 200, maxWidth: "100%" }}
          />
        )}
      </div>

      {/* Title */}
      <div>
        <label htmlFor="listing-title" className="block text-sm font-medium mb-1.5" style={{ color: "rgba(255,255,255,0.7)" }}>
          Title *
        </label>
        <input
          id="listing-title"
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          maxLength={100}
          required
          placeholder="e.g. Watercolour brush pack"
          className={inputClass}
          style={inputStyle}
        />
      </div>

      {/* Description */}
      <div>
        <label htmlFor="listing-description" className="block text-sm font-medium mb-1.5" style={{ color: "rgba(255,255,255,0.7)" }}>
          Description{" "}
          <span className="font-normal" style={{ color: "rgba(255,255,255,0.3)" }}>
            (optional)
          </span>
        </label>
        <textarea
          id="listing-description"
          value={description}
          onChange={e => setDescription(e.target.value)}
          maxLength={1000}
          rows={4}
          placeholder="Describe what buyers will receive…"
          className={`${inputClass} resize-none`}
          style={inputStyle}
        />
      </div>

      {/* Price */}
      <div>
        <label htmlFor="listing-price" className="block text-sm font-medium mb-1.5" style={{ color: "rgba(255,255,255,0.7)" }}>
          Price (USD) *
        </label>
        <div className="relative">
          <span
            className="absolute left-3 top-1/2 -translate-y-1/2 text-sm"
            style={{ color: "rgba(255,255,255,0.5)" }}
          >
            $
          </span>
          <input
            id="listing-price"
            type="number"
            value={price}
            onChange={e => setPrice(e.target.value)}
            min={MIN_PRICE}
            step="0.01"
            required
            placeholder="9.99"
            className={`${inputClass} pl-6`}
            style={inputStyle}
          />
        </div>
      </div>

      {/* Tags */}
      <div>
        <label htmlFor="listing-tags" className="block text-sm font-medium mb-1.5" style={{ color: "rgba(255,255,255,0.7)" }}>
          Tags{" "}
          <span className="font-normal" style={{ color: "rgba(255,255,255,0.3)" }}>
            comma-separated, up to {MAX_TAGS}
          </span>
        </label>
        <input
          id="listing-tags"
          type="text"
          value={tags}
          onChange={e => setTags(e.target.value)}
          placeholder="brush pack, watercolour, digital art"
          className={inputClass}
          style={inputStyle}
        />
      </div>

      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}

      <div className="flex gap-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-3 rounded-xl text-sm font-semibold text-white/80 bg-white/5 border border-white/10"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="flex-1 py-3 rounded-xl text-sm font-semibold text-white transition-opacity disabled:opacity-50"
          style={{ background: "linear-gradient(90deg, #FF3CAC, #784BA0, #2B86C5)" }}
        >
          {saving ? savingLabel : submitLabel}
        </button>
      </div>
    </form>
  )
}
