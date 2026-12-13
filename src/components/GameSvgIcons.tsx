import React from 'react';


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
