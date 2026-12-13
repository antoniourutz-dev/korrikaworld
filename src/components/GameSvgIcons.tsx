import React from 'react';
import { GuardianId } from '../game/guardians';

export const TitleEmblemSvg: React.FC<{ className?: string }> = ({
  className = 'w-full max-w-[380px] h-auto',
}) => (
  <svg
    viewBox="0 0 420 128"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    role="img"
    aria-label="IkasiGune Math Run"
  >
    {/* Alpine stone crest plaque silhouette */}
    <path
      d="M28 18L44 8H376L392 18L404 42V86L388 106L368 114H52L32 106L16 86V42L28 18Z"
      fill="#152546"
      stroke="#8FA8E0"
      strokeWidth="4"
    />
    <path
      d="M35 24L49 16H371L385 24L395 44V82L381 99L364 106H56L39 99L25 82V44L35 24Z"
      fill="#1E3563"
      stroke="#3B5B96"
      strokeWidth="2"
    />
    {/* Snow caps perched on crest corners */}
    <path
      d="M42 8H132C125 18 112 20 96 18C80 16 62 24 44 22L28 18L42 8Z"
      fill="#DCEEFF"
    />
    <path
      d="M294 8H378L392 18L374 22C354 20 338 14 322 18C308 21 298 15 294 8Z"
      fill="#DCEEFF"
    />
    {/* Small glowing mountain diamond */}
    <polygon
      points="210,12 220,22 210,32 200,22"
      fill="#62D4FF"
      stroke="#10203D"
      strokeWidth="2.5"
    />
    {/* IKASIGUNE super-title */}
    <text
      x="210"
      y="56"
      textAnchor="middle"
      fill="#B8D4FF"
      fontFamily="Fredoka, system-ui, sans-serif"
      fontWeight="700"
      fontSize="20"
      letterSpacing="4"
    >
      IKASIGUNE
    </text>
    {/* MATH RUN hero title */}
    <text
      x="210"
      y="94"
      textAnchor="middle"
      fill="#FFE27A"
      stroke="#0D182F"
      strokeWidth="6"
      paintOrder="stroke fill"
      fontFamily="Fredoka, system-ui, sans-serif"
      fontWeight="700"
      fontSize="40"
      letterSpacing="1.5"
    >
      MATH RUN
    </text>
  </svg>
);

export const PotionVialSvg: React.FC<{
  className?: string;
  fillRatio?: number;
}> = ({ className = 'w-11 h-11', fillRatio = 0.72 }) => {
  const clipId = React.useId();
  const clamped = Math.max(0.16, Math.min(1, fillRatio));
  const liquidTop = 42 - clamped * 24;
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <g transform="rotate(28 24 24)">
        {/* Cork stopper */}
        <rect
          x="19"
          y="4"
          width="10"
          height="6"
          rx="2"
          fill="#E5A855"
          stroke="#131E36"
          strokeWidth="2.4"
        />
        {/* Vial lip */}
        <rect
          x="16.5"
          y="9.5"
          width="15"
          height="4"
          rx="2"
          fill="#CFE6FF"
          stroke="#131E36"
          strokeWidth="2.2"
        />
        {/* Glass cylinder body */}
        <path
          d="M17.5 13.5H30.5V35.5C30.5 39.1 27.6 42 24 42C20.4 42 17.5 39.1 17.5 35.5V13.5Z"
          fill="#A9CEFF"
          fillOpacity="0.45"
          stroke="#131E36"
          strokeWidth="2.6"
        />
        {/* Glowing ruby elixir liquid */}
        <clipPath id={clipId}>
          <path d="M19 15H29V35.5C29 38.3 26.8 40.5 24 40.5C21.2 40.5 19 38.3 19 35.5V15Z" />
        </clipPath>
        <g clipPath={`url(#${clipId})`}>
          <rect
            x="18"
            y={liquidTop}
            width="12"
            height={44 - liquidTop}
            fill="#F43F5E"
          />
          <rect
            x="18"
            y={liquidTop}
            width="12"
            height="3.2"
            fill="#FF94A8"
          />
          <circle cx="22.5" cy={liquidTop + 7} r="1.4" fill="#FFD1DB" />
          <circle cx="25.5" cy={liquidTop + 12} r="1" fill="#FFD1DB" />
        </g>
        {/* Specular glass streak */}
        <line
          x1="20.5"
          y1="16"
          x2="20.5"
          y2="34"
          stroke="#FFFFFF"
          strokeOpacity="0.7"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
};

export const MusicNoteSvg: React.FC<{ className?: string }> = ({
  className = 'w-10 h-10',
}) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M19 33V12.5L37 8.5V29"
      stroke="#131E36"
      strokeWidth="6.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M19 33V12.5L37 8.5V29"
      stroke="#FFD866"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M19 17.5L37 13.5"
      stroke="#FFAE38"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <ellipse
      cx="14.5"
      cy="34"
      rx="6.2"
      ry="4.8"
      transform="rotate(-18 14.5 34)"
      fill="#FFD866"
      stroke="#131E36"
      strokeWidth="2.4"
    />
    <ellipse
      cx="32.5"
      cy="30"
      rx="6.2"
      ry="4.8"
      transform="rotate(-18 32.5 30)"
      fill="#FFBE3D"
      stroke="#131E36"
      strokeWidth="2.4"
    />
    <circle cx="13" cy="32.5" r="1.4" fill="#FFF7D1" />
    <circle cx="31" cy="28.5" r="1.4" fill="#FFF7D1" />
  </svg>
);

export const EuskaraLeafSvg: React.FC<{ className?: string }> = ({
  className = 'w-10 h-10',
}) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Swirling river-word speech emblem */}
    <path
      d="M8 23C8 14.2 15.2 8 24.5 8C33.8 8 40 14.2 40 22.8C40 31.4 33.4 37.5 24.5 37.5C21.6 37.5 18.9 36.8 16.5 35.6L9.5 39.5L11.8 32.4C9.4 29.8 8 26.6 8 23Z"
      fill="#2EB3A7"
      stroke="#131E36"
      strokeWidth="2.6"
      strokeLinejoin="round"
    />
    {/* Flowing river wave accent inside */}
    <path
      d="M15 21.5C17.8 18.2 21.2 18.2 24 21.5C26.8 24.8 30.2 24.8 33 21.5"
      stroke="#D9FFF9"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M16.5 27.5C19 25 21.8 25 24.3 27.5C26.8 30 29.6 30 32 27.5"
      stroke="#9CF6EB"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
  </svg>
);

export const HeartSocketSvg: React.FC<{
  filled: boolean;
  className?: string;
}> = ({ filled, className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M14 24.2C14 24.2 4.2 17.6 4.2 10.6C4.2 7.2 6.8 4.6 10 4.6C11.9 4.6 13.3 5.6 14 6.9C14.7 5.6 16.1 4.6 18 4.6C21.2 4.6 23.8 7.2 23.8 10.6C23.8 17.6 14 24.2 14 24.2Z"
      fill={filled ? '#F43F5E' : '#182644'}
      stroke="#0D162B"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    {filled ? (
      <path
        d="M8.5 8.8C9.2 7.6 10.6 7.3 11.7 7.9"
        stroke="#FFC2CE"
        strokeWidth="2"
        strokeLinecap="round"
      />
    ) : (
      <path
        d="M14 21.4C14 21.4 6.8 16.4 6.8 11C6.8 8.9 8.3 7.4 10.2 7.4"
        stroke="#334B7B"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    )}
  </svg>
);

export const ShieldSocketSvg: React.FC<{ className?: string }> = ({
  className = 'w-7 h-7',
}) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M14 3.5L23 7.2V13.8C23 19.2 18.8 23.1 14 24.8C9.2 23.1 5 19.2 5 13.8V7.2L14 3.5Z"
      fill="#47C9FF"
      stroke="#0D162B"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path
      d="M14 6.8L19.8 9.2V13.6C19.8 17.2 17 20 14 21.4"
      stroke="#C4F1FF"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

export const CoinSvg: React.FC<{ className?: string }> = ({
  className = 'w-5 h-5',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <circle
      cx="12"
      cy="12"
      r="9.5"
      fill="#F7BE38"
      stroke="#141E36"
      strokeWidth="2.2"
    />
    <circle cx="12" cy="12" r="6" stroke="#FFF2A8" strokeWidth="1.8" />
    <path
      d="M12 8.2L13.2 10.8L15.8 12L13.2 13.2L12 15.8L10.8 13.2L8.2 12L10.8 10.8L12 8.2Z"
      fill="#FFF6C4"
    />
  </svg>
);

export const GuardianAvatarSvg: React.FC<{
  id: GuardianId;
  className?: string;
}> = ({ id, className = 'w-11 h-11' }) => {
  if (id === 'ku') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#233259" stroke="#7D88CC" strokeWidth="2.5" />
        {/* Ku mountain ears & hood */}
        <polygon points="8,24 16,15 17,27" fill="#8D95C6" stroke="#141C33" strokeWidth="2" />
        <polygon points="40,24 32,15 31,27" fill="#8D95C6" stroke="#141C33" strokeWidth="2" />
        <path d="M13 26C13 15 18 9 24 9C30 9 35 15 35 26V36H13V26Z" fill="#5C6496" stroke="#141C33" strokeWidth="2.2" />
        <ellipse cx="24" cy="28" rx="9.5" ry="7.5" fill="#DFE4F7" />
        <circle cx="20.5" cy="27.5" r="2.2" fill="#172038" />
        <circle cx="27.5" cy="27.5" r="2.2" fill="#172038" />
        <polygon points="24,15 27,18.5 24,22 21,18.5" fill="#62D4FF" />
      </svg>
    );
  }
  if (id === 'kimu') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#1B3B2B" stroke="#7CB342" strokeWidth="2.5" />
        {/* Kimu twin sprout */}
        <path d="M24 14V8" stroke="#4B7D2C" strokeWidth="2.8" strokeLinecap="round" />
        <ellipse cx="18.5" cy="10" rx="5" ry="2.6" transform="rotate(-24 18.5 10)" fill="#B8E55B" stroke="#14291E" strokeWidth="1.5" />
        <ellipse cx="29.5" cy="10" rx="4.8" ry="2.5" transform="rotate(24 29.5 10)" fill="#7CB342" stroke="#14291E" strokeWidth="1.5" />
        <path d="M13 26C13 17 18 13 24 13C30 13 35 17 35 26V36H13V26Z" fill="#4B7D2C" stroke="#14291E" strokeWidth="2.2" />
        <ellipse cx="24" cy="28" rx="9.5" ry="7.5" fill="#F4EFD8" />
        <circle cx="20.5" cy="27.5" r="2.2" fill="#1A291F" />
        <circle cx="27.5" cy="27.5" r="2.2" fill="#1A291F" />
      </svg>
    );
  }
  if (id === 'doinu') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#3B251B" stroke="#E89D38" strokeWidth="2.5" />
        {/* Doinu curved golden musical horns */}
        <path d="M16 19C11 16 10 10 15 8" stroke="#FFD866" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        <path d="M32 19C37 16 38 10 33 8" stroke="#FFD866" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        <path d="M13 26C13 17 18 14 24 14C30 14 35 17 35 26V36H13V26Z" fill="#DF9432" stroke="#24150E" strokeWidth="2.2" />
        <ellipse cx="24" cy="28" rx="9.5" ry="7.5" fill="#FFF2D6" />
        <circle cx="20.5" cy="27.5" r="2.2" fill="#291910" />
        <circle cx="27.5" cy="27.5" r="2.2" fill="#291910" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="#153742" stroke="#2EB3A7" strokeWidth="2.5" />
      {/* Bira turquoise river wave crest */}
      <path d="M13 24C13 14 20 8 30 10C34 11 36 15 32 18C35 20 35 24 35 28V36H13V24Z" fill="#2EB3A7" stroke="#0F262E" strokeWidth="2.2" />
      <path d="M22 11C26 10 30 12 31 15" stroke="#8EF5E8" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <ellipse cx="23.5" cy="28" rx="9.5" ry="7.5" fill="#E8FAF8" />
      <circle cx="20" cy="27.5" r="2.2" fill="#0E252D" />
      <circle cx="27" cy="27.5" r="2.2" fill="#0E252D" />
    </svg>
  );
};
