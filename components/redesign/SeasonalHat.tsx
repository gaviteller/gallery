import type { Decorations } from "./galleryThemes"
import { Blossom } from "./SeasonalShapes"

/** The little hat tipped onto the painted G of the logo. Drawn inside the logo's own SVG. */
export default function SeasonalHat({ decorations }: { decorations: Decorations }) {
  const Hat = HATS[decorations]
  return (
    <g data-layer="seasonal-hat" transform="translate(10 -31) rotate(-16 30 20)" aria-hidden="true">
      <Hat />
    </g>
  )
}

const HATS: Record<Decorations, () => React.JSX.Element> = {
  christmas: SantaHat,
  winter: Beanie,
  halloween: WitchHat,
  spring: FlowerCrown,
}

function SantaHat() {
  return (
    <>
      <path d="M5 30C8 15 21 3 39 4C50 5 57 12 59 21C53 16 47 15 43 19C40 23 40 27 41 30Z" fill="#d42234"/>
      <path d="M39 4C50 5 57 12 59 21C55 18 51 17 47 18C47 12 44 7 39 4Z" fill="#a8172a"/>
      <rect x="1" y="26" width="46" height="11" rx="5.5" fill="#f3efe9"/>
      <path d="M5 33H43" stroke="#d9d2c6" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="0.1 4.2"/>
      <circle cx="59" cy="22" r="6.2" fill="#f3efe9"/>
      <circle cx="57.5" cy="20.5" r="2" fill="#ffffff"/>
    </>
  )
}

function Beanie() {
  return (
    <>
      <path d="M6 30C5 13 13 5 25 5S45 13 44 30Z" fill="#4f6df0" />
      <path d="M6 22Q25 16 44 22L44 27Q25 21 6 27Z" fill="#d7edff" />
      <path d="M15 9V28M25 6V27M35 9V28" stroke="#2f47bd" strokeWidth="1.3" strokeLinecap="round" opacity=".55" />
      <rect x="2" y="26" width="46" height="11" rx="5.5" fill="#8fb4ff" />
      <path d="M9 28V35M16 28V35M23 28V35M30 28V35M37 28V35M43 28V35" stroke="#5a7ff0" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="25" cy="3" r="6.5" fill="#f4f8ff" />
      <circle cx="23" cy="1.5" r="2.2" fill="#ffffff" />
    </>
  )
}

function WitchHat() {
  return (
    <>
      <path d="M10 31C15 21 20 10 25 -6C31 -8 38 -5 42 1C37 -1 34 0 33 4C35 14 39 23 43 31Z" fill="#6a3aa8" />
      <path d="M25 -6C31 -8 38 -5 42 1C37 -1 34 0 33 4L31 -2Z" fill="#4d2682" />
      <path d="M12 26Q27 32 41 25L43 31Q27 38 10 31Z" fill="#ff8a2b" />
      <rect x="22" y="26" width="9" height="8" rx="1.5" fill="none" stroke="#ffd37a" strokeWidth="2" />
      <path d="M-3 32Q26 44 56 30Q50 41 27 42Q4 42 -3 32Z" fill="#5a2f94" />
    </>
  )
}

function FlowerCrown() {
  return (
    <>
      <path d="M1 33Q26 18 53 31" fill="none" stroke="#57b98f" strokeWidth="3" strokeLinecap="round" />
      <path d="M12 25Q9 17 15 14Q19 20 12 25ZM41 24Q42 16 48 16Q49 23 41 24ZM20 32Q19 38 25 39Q27 33 20 32Z" fill="#81e3c6" />
      <Blossom x={7} y={30} size={14} petals="#ffb5dd" />
      <Blossom x={27} y={23} size={19} petals="#fb75bc" />
      <Blossom x={47} y={28} size={14} petals="#c9a6ff" />
    </>
  )
}
