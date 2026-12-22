/**
 * INSTALLABLE APP — tells phones and computers how Gallery looks when it's added to
 * the home screen ("Install app" / "Add to Home Screen"). Served at /manifest.webmanifest.
 * Icons live in /public: icon-192, icon-512 and a "maskable" one with extra margin so
 * Android can crop it to a circle or squircle without cutting the brush off.
 * See node_modules/next/dist/docs/01-app/02-guides/progressive-web-apps.md
 */
import type { MetadataRoute } from "next"

const BACKGROUND = "#090b16" // the redesigned pages' background, so the launch screen matches

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Gallery",
    short_name: "Gallery",
    description: "A home for every kind of artist. Anyone can be an artist.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: BACKGROUND,
    theme_color: BACKGROUND,
    categories: ["art", "social", "lifestyle"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}
