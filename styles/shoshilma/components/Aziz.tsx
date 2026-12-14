// Азиз, 24: серое худи, современное кафе. Кинематографичный SVG-портрет (голова + плечи/грудь):
// мягкий ключевой свет слева (окно), тёплый контровой справа (лампа), без обводок и мультяшных глаз —
// черты лица только светотенью. Живость: дыхание (период 3.6 c), лёгкое движение головы по шуму,
// взгляд в телефон (look), лёгкая улыбка (smile). Всё детерминировано (useCurrentFrame + noise).
import React, { useId } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";

export interface AzizProps {
  /** Высота фигуры в px кадра (viewBox 600×720: макушка ≈ 14%, низ кадра — середина груди). */
  height: number;
  /** 0 — смотрит вперёд, 1 — вниз в телефон. */
  look?: number;
  /** 0..1 — лёгкая улыбка. */
  smile?: number;
  /** Телефон в руке у груди (свет экрана на подбородке — статичный). */
  phone?: boolean;
  /** Куда повёрнут (лицо в 3/4). */
  facing?: "left" | "right";
  /** Цвет контрового света. */
  rim?: string;
  /** Цвет ключевого света. */
  keyLight?: string;
  style?: React.CSSProperties;
}

const SKIN = { light: "#E8B892", base: "#BE8562", mid: "#9C6447", dark: "#5E3826" };
const HOOD = { light: "#A9ADB3", base: "#767A81", dark: "#2F3237", deep: "#1E2024" };
const HAIR = { base: "#17110E", sheen: "#4A372C" };

const HEAD =
  "M310 118 C380 116 422 170 420 240 C419 300 398 338 372 362 C345 388 312 400 282 398 C258 396 240 388 230 372 C222 360 220 345 218 334 C214 328 212 322 215 316 C212 311 211 306 214 300 C210 296 200 290 198 282 C197 274 204 262 210 250 C214 240 208 228 211 218 C214 196 222 170 240 148 C260 128 285 119 310 118 Z";
const HAIR_PATH =
  "M218 174 C212 138 236 98 280 84 C330 70 392 82 418 118 C440 148 446 190 438 224 C434 250 426 264 418 276 C410 262 400 250 392 242 C386 230 374 224 362 226 C358 238 358 252 360 268 C354 270 350 270 346 268 C342 248 338 228 332 214 C316 202 302 198 292 190 C285 196 277 194 271 184 C263 186 255 182 249 174 C241 178 233 176 227 171 C223 172 220 173 218 174 Z";
const EAR = "M360 236 C378 228 393 246 390 270 C388 290 377 302 364 298 C358 282 356 256 360 236 Z";
const TORSO =
  "M-10 720 L-10 650 C4 584 66 544 158 516 C206 502 238 490 262 470 L342 470 C366 490 402 506 452 520 C532 544 590 590 612 660 L612 720 Z";

export const Aziz: React.FC<AzizProps> = ({ height, look = 1, smile = 0, phone = true, facing = "left", rim = "#FFB870", keyLight = "#FFE6C2", style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const u = (n: string) => `url(#${n}${id})`;
  const t = frame / fps;
  const L = Math.min(1, Math.max(0, look));
  const S = Math.min(1, Math.max(0, smile));

  // дыхание: период 3.6 c, грудь и плечи поднимаются на 2–3 px
  const br = Math.sin((t * 2 * Math.PI) / 3.6);
  // голова: медленный дрейф ±1.2°, наклон вниз при взгляде в телефон
  const nod = noise2D("aziz-nod", t * 0.28, 0) * 1.2;
  const sway = noise2D("aziz-sway", 0, t * 0.22) * 3;
  const headRot = -L * 7 + nod;
  const headY = 26 - br * 2 + L * 6;

  const width = (height * 600) / 720;
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 600 720"
      style={{ display: "block", overflow: "visible", transform: facing === "right" ? "scaleX(-1)" : undefined, ...style }}
    >
      <defs>
        <linearGradient id={`torso${id}`} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor={HOOD.light} />
          <stop offset="0.38" stopColor={HOOD.base} />
          <stop offset="0.8" stopColor={HOOD.dark} />
          <stop offset="1" stopColor={HOOD.deep} />
        </linearGradient>
        <linearGradient id={`hoodBack${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={HOOD.base} />
          <stop offset="1" stopColor={HOOD.deep} />
        </linearGradient>
        <linearGradient id={`collar${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={HOOD.light} />
          <stop offset="0.55" stopColor={HOOD.base} />
          <stop offset="1" stopColor={HOOD.dark} />
        </linearGradient>
        <linearGradient id={`skin${id}`} x1="0" y1="0.2" x2="1" y2="0.6">
          <stop offset="0" stopColor={SKIN.light} />
          <stop offset="0.45" stopColor={SKIN.base} />
          <stop offset="0.85" stopColor={SKIN.mid} />
          <stop offset="1" stopColor={SKIN.dark} />
        </linearGradient>
        <linearGradient id={`neck${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SKIN.dark} />
          <stop offset="0.45" stopColor={SKIN.mid} />
          <stop offset="1" stopColor={SKIN.base} />
        </linearGradient>
        <linearGradient id={`hair${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={HAIR.sheen} />
          <stop offset="0.35" stopColor={HAIR.base} />
          <stop offset="1" stopColor="#0A0706" />
        </linearGradient>
        <radialGradient id={`keyFace${id}`} cx="0.3" cy="0.42" r="0.5">
          <stop offset="0" stopColor={keyLight} stopOpacity="0.55" />
          <stop offset="1" stopColor={keyLight} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`keyChest${id}`} cx="0.2" cy="0.3" r="0.6">
          <stop offset="0" stopColor={keyLight} stopOpacity="0.35" />
          <stop offset="1" stopColor={keyLight} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`screen${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#DDF4FF" stopOpacity="0.5" />
          <stop offset="1" stopColor="#DDF4FF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`phoneBack${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3A3D44" />
          <stop offset="0.5" stopColor="#15171A" />
          <stop offset="1" stopColor="#2A2D33" />
        </linearGradient>
        <clipPath id={`headClip${id}`}>
          <path d={HEAD} />
        </clipPath>
        <clipPath id={`torsoClip${id}`}>
          <path d={TORSO} />
        </clipPath>
        <filter id={`b2${id}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2" />
        </filter>
        <filter id={`b4${id}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        <filter id={`b8${id}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
        <filter id={`b1${id}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="0.9" />
        </filter>
      </defs>

      {/* ── тело: дышит ── */}
      <g transform={`translate(${sway * 0.3} ${-br * 2.5}) translate(300 720) scale(1 ${1 + 0.006 * br}) translate(-300 -720)`}>
        {/* капюшон за шеей */}
        <path d="M196 506 C186 446 244 402 300 400 C372 398 452 424 474 478 C486 510 466 534 432 540 Z" fill={u("hoodBack")} />
        <path d={TORSO} fill={u("torso")} />
        <g clipPath={u("torsoClip")}>
          {/* ключевой свет на груди, тень справа, складки ткани */}
          <rect x="-20" y="440" width="640" height="300" fill={u("keyChest")} />
          <path d="M120 560 C160 600 170 660 160 730" stroke={HOOD.dark} strokeWidth="18" fill="none" opacity="0.35" filter={u("b8")} />
          <path d="M470 560 C440 610 436 670 446 730" stroke={HOOD.deep} strokeWidth="24" fill="none" opacity="0.45" filter={u("b8")} />
          <path d="M230 600 C260 640 330 650 380 620" stroke={HOOD.dark} strokeWidth="10" fill="none" opacity="0.25" filter={u("b4")} />
          {/* свет экрана на груди (статичный) */}
          {phone ? <ellipse cx="220" cy="640" rx="130" ry="80" fill={u("screen")} opacity="0.5" /> : null}
        </g>
        {/* контровой свет по правому плечу */}
        <path d="M352 474 C380 494 410 508 456 522 C530 546 584 590 606 652" stroke={rim} strokeWidth="6" fill="none" opacity="0.75" filter={u("b2")} />

        {/* шея */}
        <path d="M252 372 L250 484 C276 504 326 504 350 484 L352 380 Z" fill={u("neck")} />
        <path d="M332 392 L352 392 L350 482 L328 488 Z" fill={SKIN.dark} opacity="0.5" filter={u("b4")} />
        <path d="M352 388 C354 420 352 455 350 484" stroke={rim} strokeWidth="4" fill="none" opacity="0.6" filter={u("b2")} />

        {/* ворот худи */}
        <path
          d="M226 496 C252 524 288 546 302 546 C322 546 354 524 380 496 C364 484 348 476 338 472 C328 506 278 508 266 472 C252 478 238 486 226 496 Z"
          fill={u("collar")}
        />
        <path d="M266 474 C278 504 326 506 338 474" stroke={HOOD.deep} strokeWidth="6" fill="none" opacity="0.55" filter={u("b2")} />
        {/* шнурки капюшона */}
        <path d="M282 522 C280 560 276 600 272 650" stroke="#D9DBDF" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.92" />
        <path d="M322 522 C326 566 330 606 336 660" stroke="#B9BCC1" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.85" />
        <rect x="267" y="646" width="9" height="18" rx="3" fill="#8E9298" />
        <rect x="331" y="656" width="9" height="18" rx="3" fill="#6E7278" />
      </g>

      {/* ── голова ── */}
      <g transform={`translate(${sway} ${headY}) rotate(${headRot} 300 420)`}>
        {/* лицо */}
        <path d={HEAD} fill={u("skin")} />
        <g clipPath={u("headClip")}>
          <rect x="180" y="100" width="260" height="320" fill={u("keyFace")} />
          {/* тень на дальней от света стороне и под скулой */}
          <ellipse cx="380" cy="300" rx="70" ry="110" fill={SKIN.dark} opacity="0.45" filter={u("b8")} />
          <path d="M372 362 C345 388 312 400 282 398" stroke={SKIN.dark} strokeWidth="18" fill="none" opacity="0.4" filter={u("b4")} />
          {/* лёгкая щетина по челюсти */}
          <path d="M226 352 C250 392 320 396 368 352" stroke="#3B2418" strokeWidth="26" fill="none" opacity="0.13" filter={u("b4")} />
          {/* тень от волос на лбу */}
          <path d="M220 184 C248 182 300 200 338 222" stroke={SKIN.dark} strokeWidth="12" fill="none" opacity="0.35" filter={u("b4")} />
          {/* глазницы */}
          <ellipse cx="248" cy={240 + L * 2} rx="24" ry="13" fill={SKIN.dark} opacity="0.5" filter={u("b4")} />
          <ellipse cx="216" cy={239 + L * 2} rx="8" ry="9" fill={SKIN.dark} opacity="0.45" filter={u("b2")} />
          {/* брови */}
          <path d={`M230 ${222 + L * 1.5} C246 ${214 + L * 1.5} 262 ${214 + L * 1.5} 278 ${219 + L * 1.5}`} stroke="#22150F" strokeWidth="7" fill="none" strokeLinecap="round" opacity="0.8" filter={u("b1")} />
          <path d={`M212 ${224 + L * 1.5} C216 ${221 + L * 1.5} 220 ${220 + L * 1.5} 223 ${221 + L * 1.5}`} stroke="#22150F" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.7" filter={u("b1")} />
          {/* веко/ресницы: при взгляде вниз — ниже и площе */}
          <path
            d={`M234 ${243 + L * 3} Q248 ${236 + L * 6 - S * 1} 263 ${242 + L * 3}`}
            stroke="#1A0F0A"
            strokeWidth="3.6"
            fill="none"
            strokeLinecap="round"
            opacity="0.85"
            filter={u("b1")}
          />
          <path d={`M213 ${242 + L * 3} Q217 ${239 + L * 4} 221 ${242 + L * 3}`} stroke="#1A0F0A" strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.7" filter={u("b1")} />
          {/* блик в глазу (тёплый свет окна) */}
          <circle cx={251} cy={244 + L * 3.5} r="1.7" fill="#FFF6EA" opacity={0.55 * (1 - L * 0.6)} />
          {/* спинка носа — свет, крылья носа — тень */}
          <path d="M224 238 C222 252 214 266 208 278" stroke="#FFE3C8" strokeWidth="4" fill="none" opacity="0.45" filter={u("b2")} />
          <ellipse cx="224" cy="292" rx="15" ry="6" fill={SKIN.dark} opacity="0.55" filter={u("b2")} />
          <path d="M232 280 C238 286 238 294 230 296" stroke={SKIN.dark} strokeWidth="4" fill="none" opacity="0.5" filter={u("b1")} />
          {/* скула — свет, при улыбке поднимается */}
          <ellipse cx="266" cy={272 - S * 5} rx="32" ry="18" fill="#FFE0C2" opacity={0.3 + S * 0.15} filter={u("b8")} />
          {/* носогубная складка проявляется с улыбкой */}
          <path d="M234 296 C240 308 246 316 254 322" stroke={SKIN.dark} strokeWidth="4" fill="none" opacity={0.08 + S * 0.32} filter={u("b2")} />
          {/* рот */}
          <path
            d={`M217 ${318 - S * 0.5} Q234 ${321 + S * 2} ${251} ${316 - S * 6}`}
            stroke="#6B3527"
            strokeWidth="3.2"
            fill="none"
            strokeLinecap="round"
            opacity="0.75"
            filter={u("b1")}
          />
          <ellipse cx="232" cy={330 + S} rx="11" ry="3.5" fill="#F0C2A0" opacity="0.35" filter={u("b2")} />
          <ellipse cx="236" cy="344" rx="14" ry="5" fill={SKIN.dark} opacity="0.3" filter={u("b2")} />
          {/* свет экрана снизу на подбородке (статичный) */}
          {phone ? <ellipse cx="250" cy="392" rx="70" ry="40" fill={u("screen")} opacity="0.6" /> : null}
        </g>
        {/* ухо */}
        <path d={EAR} fill={SKIN.mid} />
        <path d="M366 246 C378 246 384 262 380 280 C376 270 370 258 366 246 Z" fill={SKIN.dark} opacity="0.55" filter={u("b2")} />
        <path d="M372 232 C388 236 396 256 392 278" stroke={rim} strokeWidth="4" fill="none" opacity="0.8" filter={u("b1")} />

        {/* контровой свет по затылку и челюсти */}
        <path d="M400 168 C420 205 422 270 404 318 C394 342 382 354 372 362" stroke={rim} strokeWidth="6" fill="none" opacity="0.8" filter={u("b2")} />

        {/* волосы */}
        <path d={HAIR_PATH} fill={u("hair")} filter={u("b1")} />
        <path d="M232 150 C254 110 300 90 350 90" stroke={HAIR.sheen} strokeWidth="10" fill="none" opacity="0.55" filter={u("b4")} />
        <path d="M246 132 C276 108 320 100 356 106 M268 116 C300 96 340 94 378 108 M240 160 C262 150 290 156 318 176" stroke="#5A4436" strokeWidth="2" fill="none" opacity="0.4" filter={u("b1")} />
        <path d="M404 106 C434 134 448 184 441 224 C437 250 428 264 418 276" stroke={rim} strokeWidth="5" fill="none" opacity="0.85" filter={u("b2")} />
      </g>

      {/* ── рука с телефоном у груди ── */}
      {phone ? (
        <g transform={`translate(0 ${-br * 2.5})`}>
          <g transform="rotate(-24 196 650)">
            <rect x="150" y="572" width="88" height="170" rx="16" fill={u("phoneBack")} />
            <rect x="150" y="572" width="88" height="170" rx="16" fill="none" stroke="#DDF4FF" strokeWidth="2.5" opacity="0.6" />
            <circle cx="172" cy="596" r="8" fill="#0B0C0E" opacity="0.8" />
          </g>
          <path d="M138 704 C132 668 156 640 192 636 C230 632 262 652 266 682 C270 712 246 730 204 730 L150 730 Z" fill={u("skin")} />
          <path d="M160 664 C186 660 214 662 240 670 M154 688 C184 684 216 686 246 694" stroke={SKIN.dark} strokeWidth="3" fill="none" opacity="0.4" filter={u("b1")} />
          <path d="M150 668 C170 646 196 640 222 642" stroke="#FFE3C8" strokeWidth="5" fill="none" opacity="0.4" filter={u("b2")} />
        </g>
      ) : null}
    </svg>
  );
};

export default Aziz;
