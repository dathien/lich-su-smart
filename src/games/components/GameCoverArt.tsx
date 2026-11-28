import { useState } from 'react';
import type { GameDefinition, SvgCoverVariant } from '../gamesCatalog';

function BespokeSvgCover({ variant, title }: { variant: SvgCoverVariant; title: string }) {
  if (variant === 'svg_dong_son_cards') {
    return (
      <svg viewBox="0 0 400 300" className="w-full h-full object-cover" role="img" aria-label={title}>
        <defs>
          <linearGradient id="bg-cards" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0f1f3a" />
            <stop offset="55%" stopColor="#142644" />
            <stop offset="100%" stopColor="#263d63" />
          </linearGradient>
          <linearGradient id="gold-trim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E8CB91" />
            <stop offset="100%" stopColor="#B28A43" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill="url(#bg-cards)" />
        {/* Subtle Dong Son concentric rings */}
        <circle cx="200" cy="150" r="118" fill="none" stroke="#B28A43" strokeOpacity="0.18" strokeWidth="1.5" strokeDasharray="4 4" />
        <circle cx="200" cy="150" r="88" fill="none" stroke="#E8CB91" strokeOpacity="0.15" strokeWidth="1" />
        {/* Back tilted card */}
        <g transform="translate(88, 52) rotate(-9 62 88)">
          <rect width="124" height="176" rx="14" fill="#1a3157" stroke="url(#gold-trim)" strokeWidth="2.5" />
          <rect x="10" y="10" width="104" height="156" rx="9" fill="none" stroke="#E8CB91" strokeOpacity="0.35" strokeWidth="1" />
          <circle cx="62" cy="88" r="28" fill="none" stroke="#E8CB91" strokeWidth="1.8" />
          {Array.from({ length: 12 }).map((_, i) => {
            const ang = (i * Math.PI) / 6;
            return (
              <line
                key={i}
                x1={62 + Math.cos(ang) * 10}
                y1={88 + Math.sin(ang) * 10}
                x2={62 + Math.cos(ang) * 24}
                y2={88 + Math.sin(ang) * 24}
                stroke="#E8CB91"
                strokeWidth="1.6"
              />
            );
          })}
          <circle cx="62" cy="88" r="7" fill="#E8CB91" />
        </g>
        {/* Front tilted face-up parchment card */}
        <g transform="translate(188, 48) rotate(8 64 90)">
          <rect width="128" height="180" rx="14" fill="#F8F6F0" stroke="url(#gold-trim)" strokeWidth="2.8" />
          <rect x="10" y="10" width="108" height="160" rx="9" fill="none" stroke="#B28A43" strokeOpacity="0.45" strokeWidth="1" />
          <circle cx="64" cy="64" r="22" fill="#142644" />
          <path d="M54 65 L61 72 L75 57" fill="none" stroke="#E8CB91" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="26" y="106" width="76" height="8" rx="4" fill="#142644" opacity="0.85" />
          <rect x="34" y="124" width="60" height="6" rx="3" fill="#795C3A" opacity="0.55" />
          <rect x="42" y="140" width="44" height="6" rx="3" fill="#B28A43" opacity="0.55" />
        </g>
      </svg>
    );
  }

  if (variant === 'svg_archive_manuscript') {
    return (
      <svg viewBox="0 0 400 300" className="w-full h-full object-cover" role="img" aria-label={title}>
        <defs>
          <linearGradient id="bg-ms" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1b263b" />
            <stop offset="100%" stopColor="#35271a" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill="url(#bg-ms)" />
        {/* Parchment folio */}
        <rect x="66" y="34" width="268" height="232" rx="10" fill="#F5ECD7" stroke="#B28A43" strokeWidth="2.5" />
        <rect x="78" y="46" width="244" height="208" rx="6" fill="none" stroke="#795C3A" strokeOpacity="0.35" strokeWidth="1" />
        {/* Archival lines */}
        <rect x="102" y="72" width="142" height="9" rx="4" fill="#142644" opacity="0.8" />
        <rect x="102" y="96" width="192" height="6" rx="3" fill="#795C3A" opacity="0.45" />
        <rect x="102" y="114" width="180" height="6" rx="3" fill="#795C3A" opacity="0.45" />
        <rect x="102" y="132" width="140" height="12" rx="3" fill="#E8CB91" opacity="0.85" />
        <rect x="102" y="156" width="190" height="6" rx="3" fill="#795C3A" opacity="0.45" />
        <rect x="102" y="174" width="166" height="6" rx="3" fill="#795C3A" opacity="0.45" />
        {/* Crimson imperial stamp */}
        <rect x="256" y="192" width="44" height="44" rx="6" fill="#991B1B" opacity="0.88" stroke="#F8F6F0" strokeWidth="1.5" />
        <rect x="262" y="198" width="32" height="32" rx="3" fill="none" stroke="#F8F6F0" strokeOpacity="0.7" strokeWidth="1.2" />
        {/* Magnifying loupe */}
        <g transform="translate(242, 118)">
          <circle cx="0" cy="0" r="36" fill="#E8CB91" fillOpacity="0.16" stroke="#B28A43" strokeWidth="5" />
          <line x1="25" y1="25" x2="54" y2="54" stroke="#795C3A" strokeWidth="9" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  if (variant === 'svg_scales_truth') {
    return (
      <svg viewBox="0 0 400 300" className="w-full h-full object-cover" role="img" aria-label={title}>
        <defs>
          <linearGradient id="bg-scale" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#142644" />
            <stop offset="100%" stopColor="#243a5e" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill="url(#bg-scale)" />
        <circle cx="200" cy="148" r="106" fill="none" stroke="#E8CB91" strokeOpacity="0.2" strokeWidth="1.2" />
        {/* Center brass pillar */}
        <rect x="195" y="74" width="10" height="150" rx="4" fill="#E8CB91" />
        <rect x="150" y="220" width="100" height="14" rx="5" fill="#B28A43" />
        {/* Balance beam */}
        <line x1="98" y1="100" x2="302" y2="100" stroke="#E8CB91" strokeWidth="5" strokeLinecap="round" />
        <circle cx="200" cy="100" r="10" fill="#B28A43" stroke="#F8F6F0" strokeWidth="2" />
        {/* Left pan - True (Emerald) */}
        <line x1="110" y1="100" x2="90" y2="162" stroke="#E8CB91" strokeWidth="1.6" />
        <line x1="110" y1="100" x2="130" y2="162" stroke="#E8CB91" strokeWidth="1.6" />
        <path d="M78 162 Q110 186 142 162 Z" fill="#22C55E" fillOpacity="0.88" stroke="#F8F6F0" strokeWidth="1.5" />
        <path d="M100 144 L108 152 L123 135" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        {/* Right pan - False (Crimson) */}
        <line x1="290" y1="100" x2="270" y2="162" stroke="#E8CB91" strokeWidth="1.6" />
        <line x1="290" y1="100" x2="310" y2="162" stroke="#E8CB91" strokeWidth="1.6" />
        <path d="M258 162 Q290 186 322 162 Z" fill="#EF4444" fillOpacity="0.88" stroke="#F8F6F0" strokeWidth="1.5" />
        <path d="M282 136 L298 152 M298 136 L282 152" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (variant === 'svg_lightning_streak') {
    return (
      <svg viewBox="0 0 400 300" className="w-full h-full object-cover" role="img" aria-label={title}>
        <defs>
          <linearGradient id="bg-streak" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#101e36" />
            <stop offset="60%" stopColor="#142644" />
            <stop offset="100%" stopColor="#3a2915" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill="url(#bg-streak)" />
        {/* Astrolabe rings */}
        <circle cx="200" cy="150" r="110" fill="none" stroke="#B28A43" strokeOpacity="0.3" strokeWidth="2" strokeDasharray="8 6" />
        <circle cx="200" cy="150" r="82" fill="none" stroke="#E8CB91" strokeOpacity="0.45" strokeWidth="2.5" />
        <path d="M200 68 A82 82 0 1 1 124 180" fill="none" stroke="#E8CB91" strokeWidth="6" strokeLinecap="round" />
        {/* Gilded lightning emblem */}
        <polygon points="212,86 156,160 198,160 184,218 246,138 202,138" fill="#E8CB91" stroke="#795C3A" strokeWidth="2" />
      </svg>
    );
  }

  // svg_grand_medallion
  return (
    <svg viewBox="0 0 400 300" className="w-full h-full object-cover" role="img" aria-label={title}>
      <defs>
        <linearGradient id="bg-grand" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0f1e38" />
          <stop offset="50%" stopColor="#1a3157" />
          <stop offset="100%" stopColor="#2e2214" />
        </linearGradient>
        <radialGradient id="medal-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#E8CB91" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#142644" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="300" fill="url(#bg-grand)" />
      <circle cx="200" cy="150" r="125" fill="url(#medal-glow)" />
      {/* 4 Quadrant Olympiad Seals */}
      <circle cx="86" cy="78" r="24" fill="#142644" stroke="#B28A43" strokeWidth="2" />
      <circle cx="314" cy="78" r="24" fill="#142644" stroke="#B28A43" strokeWidth="2" />
      <circle cx="86" cy="222" r="24" fill="#142644" stroke="#B28A43" strokeWidth="2" />
      <circle cx="314" cy="222" r="24" fill="#142644" stroke="#B28A43" strokeWidth="2" />
      <line x1="110" y1="92" x2="152" y2="122" stroke="#E8CB91" strokeOpacity="0.45" strokeWidth="1.5" />
      <line x1="290" y1="92" x2="248" y2="122" stroke="#E8CB91" strokeOpacity="0.45" strokeWidth="1.5" />
      <line x1="110" y1="208" x2="152" y2="178" stroke="#E8CB91" strokeOpacity="0.45" strokeWidth="1.5" />
      <line x1="290" y1="208" x2="248" y2="178" stroke="#E8CB91" strokeOpacity="0.45" strokeWidth="1.5" />
      {/* Central 14-ray Dong Son Olympiad Medallion */}
      <circle cx="200" cy="150" r="68" fill="#142644" stroke="#E8CB91" strokeWidth="4" />
      <circle cx="200" cy="150" r="56" fill="none" stroke="#B28A43" strokeWidth="1.5" strokeDasharray="3 3" />
      {Array.from({ length: 14 }).map((_, i) => {
        const ang = (i * 2 * Math.PI) / 14;
        return (
          <line
            key={i}
            x1={200 + Math.cos(ang) * 18}
            y1={150 + Math.sin(ang) * 18}
            x2={200 + Math.cos(ang) * 48}
            y2={150 + Math.sin(ang) * 48}
            stroke="#E8CB91"
            strokeWidth="2.2"
          />
        );
      })}
      <circle cx="200" cy="150" r="18" fill="#E8CB91" stroke="#795C3A" strokeWidth="2" />
    </svg>
  );
}

export function GameCoverArt({
  game,
  className = 'h-44 w-full',
}: {
  game: GameDefinition;
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-[#142644] ${className}`}>
      {game.coverImage && !imgFailed ? (
        <img
          src={game.coverImage}
          alt={game.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <BespokeSvgCover variant={game.svgCover ?? 'svg_grand_medallion'} title={game.title} />
      )}
      {/* Measured scrim for crisp overlay readability */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#142644]/90 via-[#142644]/25 to-transparent" />
      <div className="pointer-events-none absolute bottom-2.5 left-3.5 right-3.5 flex items-end justify-between gap-2 text-white">
        <span className="text-xs font-semibold tracking-wide text-[#E8CB91]">
          #{String(game.number).padStart(2, '0')} · {game.displayBadgeTitle}
        </span>
      </div>
    </div>
  );
}
