'use client';
import {useId} from 'react';
import {galleryThemes,PaintTheme} from './galleryThemes';

/** Shared header logo. The original supplied artwork is preserved intact.
 * A nested SVG viewport isolates its painted G without redrawing or simplifying it.
 * The adjacent ALLERY and tagline remain crisp vector elements.
 * Keep public/branding/gallery-original.png when integrating this component.
 */
export default function GalleryLogo({theme=galleryThemes[0],santaHat=false}:{theme?:PaintTheme;santaHat?:boolean}){
 const uid=useId().replace(/:/g,'');
 const letters=`${uid}-letters`;
 const event=theme.id!=='gallery';
 const stops=event?theme.stops:['#f56ada','#bc86fa','#65deee'];
 return <svg className="gallery-logo" viewBox="0 -13 350 121" role="img" aria-label="Gallery. Anyone can be an artist" style={santaHat?{overflow:'visible'}:undefined}>
 <defs><linearGradient id={letters}>{stops.map((color,i)=><stop key={i} offset={`${100*i/(stops.length-1)}%`} stopColor={color}/>)}</linearGradient></defs>
 <svg data-layer="original-painted-g" x="-2" y="-12" width="109" height="111" viewBox="285 145 750 765" preserveAspectRatio="xMidYMid meet" overflow="hidden" style={{mixBlendMode:'screen'}} aria-hidden="true">
 <g style={{isolation:'isolate'}}><image href="/branding/gallery-original.png" x="0" y="0" width="1254" height="1254" style={event?{filter:'grayscale(1)'}:undefined}/>{event&&<rect data-layer="event-palette" x="285" y="145" width="750" height="765" fill={`url(#${letters})`} style={{mixBlendMode:'color'}}/>}</g>
 </svg>
 <g data-layer="wordmark" fill="none" stroke={`url(#${letters})`} strokeWidth="1.65" strokeLinecap="square" strokeLinejoin="miter">
 <path d="M108 74L124 30L140 74M151 30V74H176M188 30V74H213M227 30H253M227 52H251M227 74H253M267 74V30H280Q299 30 298 42Q298 54 268 53M282 53L301 74M310 30L327 51L344 30M327 51V74"/>
 </g>
 <text x="108" y="96" fill={`url(#${letters})`} fontFamily="Arial, Helvetica, sans-serif" fontSize="8.4" letterSpacing="2.15">ANYONE CAN BE AN ARTIST</text>
 {santaHat&&<SantaHat/>}
 </svg>;
}

/** Christmas: a small hand-drawn Santa hat tipped onto the top-left of the painted G. */
function SantaHat(){
 return <g data-layer="santa-hat" transform="translate(10 -31) rotate(-16 30 20)" aria-hidden="true">
  <path d="M5 30C8 15 21 3 39 4C50 5 57 12 59 21C53 16 47 15 43 19C40 23 40 27 41 30Z" fill="#d42234"/>
  <path d="M39 4C50 5 57 12 59 21C55 18 51 17 47 18C47 12 44 7 39 4Z" fill="#a8172a"/>
  <rect x="1" y="26" width="46" height="11" rx="5.5" fill="#f3efe9"/>
  <path d="M5 33H43" stroke="#d9d2c6" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="0.1 4.2"/>
  <circle cx="59" cy="22" r="6.2" fill="#f3efe9"/>
  <circle cx="57.5" cy="20.5" r="2" fill="#ffffff"/>
 </g>;
}
