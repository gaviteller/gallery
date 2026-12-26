/** Profile picture, or the person's initial when they have no photo. */
export function Avatar({ src, name, className = "avatar" }: { src: string | null | undefined; name: string; className?: string }) {
  if (src) return <img className={className} src={src} alt={name} />
  return <span className={`${className} gx-avatar-fallback`} aria-label={name}>{(name || "?")[0].toUpperCase()}</span>
}
