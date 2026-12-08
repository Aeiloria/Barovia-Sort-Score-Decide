import React from "react";

/**
 * Refined Spanish Gothic Rose Window (Rosetón) inspired by León & Burgos cathedrals.
 * Renders warm limestone stone tracery with luminous jewel-toned stained glass panes.
 */
export function RoseWindowMedallion({ className = "h-16 w-16" }: { className?: string }) {
  const petals = [
    { angle: 0, fill: "#8F2233" },    // Cathedral Ruby
    { angle: 45, fill: "#C27D21" },   // Burnished Amber
    { angle: 90, fill: "#236B54" },   // Cloister Emerald
    { angle: 135, fill: "#245685" },  // Clerestory Sapphire
    { angle: 180, fill: "#663775" },  // Vespers Amethyst
    { angle: 225, fill: "#9B3345" },  // Garnet Rose
    { angle: 270, fill: "#B57828" },  // Ochre Gold
    { angle: 315, fill: "#2E6A78" },  // Deep Teal Glass
  ];

  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Outer carved limestone molding */}
      <circle cx="60" cy="60" r="56" fill="#F1EBE0" stroke="#BFA98E" strokeWidth="1.5" />
      <circle cx="60" cy="60" r="50" fill="#FFFDF9" stroke="#CBBBA4" strokeWidth="1" />

      {/* 8 pointed Gothic lancet stained-glass petals */}
      {petals.map((p) => (
        <g key={p.angle} transform={`rotate(${p.angle} 60 60)`}>
          <path
            d="M60 13 C66 23 68 35 60 47 C52 35 54 23 60 13 Z"
            fill={p.fill}
            fillOpacity="0.82"
            stroke="#3D3128"
            strokeWidth="1.2"
          />
          {/* Small quatrefoil oculus near outer rim */}
          <circle
            cx="60"
            cy="21"
            r="2.4"
            fill="#FFFDF9"
            fillOpacity="0.85"
            stroke="#3D3128"
            strokeWidth="0.8"
          />
        </g>
      ))}

      {/* Inner leaded stone ring */}
      <circle cx="60" cy="60" r="15" fill="#F6F1E9" stroke="#3D3128" strokeWidth="1.2" />
      <circle cx="60" cy="60" r="9" fill="#C27D21" fillOpacity="0.85" stroke="#3D3128" strokeWidth="1" />
      <circle cx="60" cy="60" r="3.2" fill="#FFFDF9" stroke="#3D3128" strokeWidth="0.8" />
    </svg>
  );
}

/**
 * Subtle Gothic pointed-arch filigree ornament used sparingly beside architectural headings.
 */
export function LancetArchMark({ className = "h-5 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 30"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M3 28V14C3 8.2 7.2 3.8 12 2C16.8 3.8 21 8.2 21 14V28"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path
        d="M7.5 28V15C7.5 11.4 9.5 8.6 12 7.2C14.5 8.6 16.5 11.4 16.5 15V28"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.6"
      />
      <circle cx="12" cy="12" r="1.8" fill="currentColor" fillOpacity="0.7" />
    </svg>
  );
}
