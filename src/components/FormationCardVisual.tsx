import React, { useState } from 'react';
import { Mountain, Flame, Waves, Trees, Sun, Snowflake, Compass, Layers } from 'lucide-react';
import type { GeologicalCategory, GeologicalFormation } from '../types/geology';
import { CATEGORY_COLORS } from '../data/formations';

interface Props {
  formation: GeologicalFormation;
  className?: string;
}

function CategoryGlyph({ category }: { category: GeologicalCategory }) {
  const cls = 'w-6 h-6';
  switch (category) {
    case 'Desert':
      return <Sun className={cls} />;
    case 'Volcano':
      return <Flame className={cls} />;
    case 'Mountain':
      return <Mountain className={cls} />;
    case 'Glacier':
      return <Snowflake className={cls} />;
    case 'Forest':
      return <Trees className={cls} />;
    case 'Coastal':
    case 'Island':
      return <Waves className={cls} />;
    case 'Plateau':
      return <Layers className={cls} />;
    default:
      return <Compass className={cls} />;
  }
}

export const FormationCardVisual: React.FC<Props> = ({ formation, className = 'h-48' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const accent = CATEGORY_COLORS[formation.category];

  if (formation.imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-slate-900 ${className}`}>
        <img
          src={formation.imageUrl}
          alt={`${formation.name} — ${formation.classification}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080D18] via-black/25 to-transparent" />
      </div>
    );
  }

  // Bespoke Topographic SVG Survey Plate (fallback or non-image slots)
  const seed = formation.name.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const shift = (seed % 40) - 20;

  return (
    <div
      className={`relative overflow-hidden bg-[#0B1220] flex flex-col justify-between p-4 ${className}`}
      style={{
        backgroundImage: `radial-gradient(circle at ${65 + shift / 2}% 30%, ${accent}24, transparent 65%)`,
      }}
    >
      <svg
        viewBox="0 0 400 180"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full opacity-45 pointer-events-none"
        aria-hidden="true"
      >
        {[0, 1, 2, 3, 4, 5].map((ring) => {
          const offset = ring * 14;
          return (
            <path
              key={ring}
              d={`M -20 ${150 - offset} Q ${110 + shift} ${70 + offset * 0.6}, 210 ${110 - offset * 0.5} T 420 ${85 + offset * 0.4}`}
              fill="none"
              stroke={accent}
              strokeOpacity={0.18 + ring * 0.08}
              strokeWidth="1.2"
            />
          );
        })}
        <line x1="0" y1="90" x2="400" y2="90" stroke="#334155" strokeDasharray="3 4" strokeWidth="0.8" />
        <line x1="200" y1="0" x2="200" y2="180" stroke="#334155" strokeDasharray="3 4" strokeWidth="0.8" />
      </svg>

      <div className="relative z-10 flex items-center justify-between">
        <span
          className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-700/80 bg-slate-900/80"
          style={{ color: accent }}
        >
          <CategoryGlyph category={formation.category} />
        </span>
        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
          {formation.lat.toFixed(2)}°, {formation.lng.toFixed(2)}°
        </span>
      </div>

      <div className="relative z-10 flex items-end justify-between text-xs font-mono text-slate-400">
        <span>ELEV {formation.elevationM.toLocaleString()} m</span>
        <span>{formation.category.toUpperCase()}</span>
      </div>
    </div>
  );
};
