import React from 'react';

export function AuthStudioIllustration() {
  return (
    <svg
      viewBox="0 0 420 300"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="TeamBoard workspace architecture illustration"
      className="w-full h-auto select-none"
    >
      <defs>
        <pattern
          id="auth-studio-grid"
          width="24"
          height="24"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 24 0 L 0 0 0 24"
            stroke="currentColor"
            strokeOpacity="0.06"
            strokeWidth="1"
          />
        </pattern>
        <linearGradient id="auth-blue-glow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--accent-blue)" stopOpacity="0.28" />
          <stop offset="100%" stopColor="var(--accent-blue)" stopOpacity="0.04" />
        </linearGradient>
        <linearGradient id="auth-bar-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--accent-blue)" stopOpacity="0.95" />
          <stop offset="100%" stopColor="var(--accent-blue)" stopOpacity="0.55" />
        </linearGradient>
      </defs>

      {/* Architectural Grid Canvas */}
      <rect
        x="8"
        y="8"
        width="404"
        height="284"
        rx="24"
        fill="url(#auth-studio-grid)"
        stroke="var(--border-card)"
        strokeWidth="1"
      />

      {/* Ambient Geometric Ring */}
      <circle
        cx="210"
        cy="148"
        r="106"
        fill="url(#auth-blue-glow)"
      />
      <circle
        cx="210"
        cy="148"
        r="128"
        stroke="var(--border-card)"
        strokeDasharray="4 6"
        strokeWidth="1"
      />

      {/* Top Left Card: Notice Board Module */}
      <g>
        <rect
          x="32"
          y="34"
          width="174"
          height="108"
          rx="16"
          fill="var(--bg-elevated)"
          stroke="var(--border-card)"
          strokeWidth="1.2"
        />
        <rect
          x="46"
          y="48"
          width="24"
          height="24"
          rx="8"
          fill="var(--accent-blue)"
          fillOpacity="0.16"
          stroke="var(--accent-blue)"
          strokeOpacity="0.4"
          strokeWidth="1"
        />
        <path
          d="M54 60L57.5 63.5L63 57"
          stroke="var(--accent-blue)"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect
          x="80"
          y="51"
          width="74"
          height="7"
          rx="3.5"
          fill="currentColor"
          fillOpacity="0.82"
        />
        <rect
          x="80"
          y="63"
          width="48"
          height="5"
          rx="2.5"
          fill="currentColor"
          fillOpacity="0.28"
        />
        <line
          x1="46"
          y1="86"
          x2="192"
          y2="86"
          stroke="var(--border-subtle)"
          strokeWidth="1"
        />
        <rect
          x="46"
          y="96"
          width="112"
          height="6"
          rx="3"
          fill="currentColor"
          fillOpacity="0.45"
        />
        <rect
          x="46"
          y="109"
          width="86"
          height="5"
          rx="2.5"
          fill="currentColor"
          fillOpacity="0.22"
        />
        <circle cx="182" cy="108" r="7" fill="var(--accent-blue)" />
        <path
          d="M179.5 108H184.5M182 105.5V110.5"
          stroke="white"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </g>

      {/* Top Right Card: Activity Capsule Bars */}
      <g>
        <rect
          x="220"
          y="46"
          width="168"
          height="112"
          rx="16"
          fill="var(--bg-elevated)"
          stroke="var(--border-card)"
          strokeWidth="1.2"
        />
        <rect
          x="236"
          y="60"
          width="58"
          height="6"
          rx="3"
          fill="currentColor"
          fillOpacity="0.72"
        />
        <rect
          x="332"
          y="58"
          width="40"
          height="10"
          rx="5"
          fill="#22C55E"
          fillOpacity="0.18"
        />
        <rect
          x="338"
          y="61.5"
          width="28"
          height="3"
          rx="1.5"
          fill="#22C55E"
        />

        {/* Capsule Bars */}
        <rect
          x="240"
          y="108"
          width="16"
          height="34"
          rx="6"
          fill="currentColor"
          fillOpacity="0.1"
          stroke="var(--border-card)"
          strokeWidth="1"
        />
        <rect
          x="264"
          y="96"
          width="16"
          height="46"
          rx="6"
          fill="currentColor"
          fillOpacity="0.1"
          stroke="var(--border-card)"
          strokeWidth="1"
        />
        <rect
          x="288"
          y="102"
          width="16"
          height="40"
          rx="6"
          fill="currentColor"
          fillOpacity="0.1"
          stroke="var(--border-card)"
          strokeWidth="1"
        />
        <rect
          x="312"
          y="80"
          width="18"
          height="62"
          rx="7"
          fill="url(#auth-bar-fill)"
        />
        <rect
          x="338"
          y="92"
          width="16"
          height="50"
          rx="6"
          fill="currentColor"
          fillOpacity="0.1"
          stroke="var(--border-card)"
          strokeWidth="1"
        />
        <rect
          x="362"
          y="100"
          width="14"
          height="42"
          rx="6"
          fill="currentColor"
          fillOpacity="0.1"
          stroke="var(--border-card)"
          strokeWidth="1"
        />
      </g>

      {/* Bottom Left Card: Team Directory Nodes */}
      <g>
        <rect
          x="44"
          y="162"
          width="164"
          height="104"
          rx="16"
          fill="var(--bg-elevated)"
          stroke="var(--border-card)"
          strokeWidth="1.2"
        />
        {/* Row 1 */}
        <circle cx="66" cy="186" r="10" fill="var(--accent-blue)" fillOpacity="0.22" stroke="var(--accent-blue)" strokeWidth="1.2" />
        <rect x="84" y="180" width="68" height="6" rx="3" fill="currentColor" fillOpacity="0.78" />
        <rect x="84" y="190" width="46" height="4" rx="2" fill="currentColor" fillOpacity="0.28" />
        <circle cx="190" cy="186" r="3" fill="#22C55E" />

        {/* Row 2 */}
        <circle cx="66" cy="216" r="10" fill="#F97316" fillOpacity="0.2" stroke="#F97316" strokeWidth="1.2" />
        <rect x="84" y="210" width="58" height="6" rx="3" fill="currentColor" fillOpacity="0.72" />
        <rect x="84" y="220" width="40" height="4" rx="2" fill="currentColor" fillOpacity="0.28" />
        <circle cx="190" cy="216" r="3" fill="var(--accent-blue)" />

        {/* Row 3 */}
        <circle cx="66" cy="246" r="10" fill="#A855F7" fillOpacity="0.2" stroke="#A855F7" strokeWidth="1.2" />
        <rect x="84" y="240" width="64" height="6" rx="3" fill="currentColor" fillOpacity="0.65" />
        <rect x="84" y="250" width="48" height="4" rx="2" fill="currentColor" fillOpacity="0.25" />
        <circle cx="190" cy="246" r="3" fill="#A855F7" />
      </g>

      {/* Bottom Right Card: Shared Documents & Shield Hub */}
      <g>
        <rect
          x="224"
          y="174"
          width="156"
          height="92"
          rx="16"
          fill="var(--bg-elevated)"
          stroke="var(--border-card)"
          strokeWidth="1.2"
        />
        {/* Segmented Donut Ring Mini */}
        <circle
          cx="262"
          cy="220"
          r="21"
          stroke="currentColor"
          strokeOpacity="0.1"
          strokeWidth="7"
        />
        <path
          d="M 262 199 A 21 21 0 0 1 282 226"
          stroke="var(--accent-blue)"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M 277 235 A 21 21 0 0 1 247 235"
          stroke="#22C55E"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M 242 225 A 21 21 0 0 1 255 200"
          stroke="#F97316"
          strokeWidth="7"
          strokeLinecap="round"
        />

        {/* Doc Lines */}
        <rect x="298" y="200" width="64" height="6" rx="3" fill="currentColor" fillOpacity="0.75" />
        <rect x="298" y="213" width="48" height="5" rx="2.5" fill="currentColor" fillOpacity="0.32" />
        <rect x="298" y="226" width="56" height="5" rx="2.5" fill="currentColor" fillOpacity="0.24" />
        <rect x="298" y="239" width="38" height="5" rx="2.5" fill="var(--accent-blue)" fillOpacity="0.7" />
      </g>

      {/* Connecting Orchestration Node */}
      <g>
        <path
          d="M206 106 H214 V196 H224"
          stroke="var(--accent-blue)"
          strokeOpacity="0.45"
          strokeWidth="1.4"
          strokeDasharray="3 3"
        />
        <circle
          cx="214"
          cy="152"
          r="15"
          fill="var(--bg-card)"
          stroke="var(--accent-blue)"
          strokeWidth="1.6"
        />
        <path
          d="M214 144.5L220 147.2V151.6C220 155.3 217.4 158.6 214 159.5C210.6 158.6 208 155.3 208 151.6V147.2L214 144.5Z"
          fill="var(--accent-blue)"
          fillOpacity="0.2"
          stroke="var(--accent-blue)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
