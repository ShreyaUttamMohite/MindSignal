import React from 'react';

interface GaugeProps {
  score: number;
  maxScore?: number;
  size?: 'sm' | 'md' | 'lg';
  showTicks?: boolean;
}

export const Gauge: React.FC<GaugeProps> = ({
  score,
  maxScore = 10,
  size = 'md',
  showTicks = true,
}) => {
  const clamped = Math.max(0, Math.min(maxScore, score));
  const percentage = clamped / maxScore; // 0 to 1

  // Arc math: 180 degree semi-circle from left to right
  const radius = 80;
  const cx = 100;
  const cy = 95;
  const arcLength = Math.PI * radius; // approx 251.3
  const strokeDashoffset = arcLength * (1 - percentage);

  let bandColor = '#EF4444'; // Red
  let bandLabel = 'Needs Care';
  if (clamped >= 7.5) {
    bandColor = '#10B981'; // Emerald
    bandLabel = 'Healthy / Resilient';
  } else if (clamped >= 5.0) {
    bandColor = '#E3B341'; // Amber
    bandLabel = 'Moderate / Balanced';
  }

  const dimensions = {
    sm: { width: 140, height: 90, numSize: 'text-2xl', subSize: 'text-xs' },
    md: { width: 200, height: 130, numSize: 'text-4xl', subSize: 'text-sm' },
    lg: { width: 260, height: 165, numSize: 'text-5xl', subSize: 'text-base' },
  }[size];

  return (
    <div className="flex flex-col items-center justify-center relative">
      <svg
        viewBox="0 0 200 120"
        style={{ width: dimensions.width, height: dimensions.height }}
        className="overflow-visible"
        aria-label={`Mental health score gauge showing ${clamped.toFixed(2)} out of 10`}
      >
        <defs>
          <linearGradient id="gaugeScoreGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#EF4444" />
            <stop offset="45%" stopColor="#E3B341" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
        </defs>

        {/* Background track */}
        <path
          d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
          fill="none"
          stroke="rgba(255, 255, 255, 0.12)"
          strokeWidth="14"
          strokeLinecap="round"
        />

        {/* Dynamic filled arc */}
        <path
          d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
          fill="none"
          stroke="url(#gaugeScoreGrad)"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={arcLength}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-1000 ease-out"
        />

        {/* Optional Ticks */}
        {showTicks && (
          <g opacity="0.3">
            {[0, 2, 4, 6, 8, 10].map((val) => {
              const angle = Math.PI - (val / 10) * Math.PI;
              const x1 = cx + (radius - 12) * Math.cos(angle);
              const y1 = cy - (radius - 12) * Math.sin(angle);
              const x2 = cx + (radius - 4) * Math.cos(angle);
              const y2 = cy - (radius - 4) * Math.sin(angle);
              return (
                <line
                  key={val}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
              );
            })}
          </g>
        )}

        {/* Center needle indicator dot */}
        <circle cx={cx} cy={cy} r="5" fill="#ffffff" opacity="0.8" />
      </svg>

      {/* Score readout */}
      <div className="text-center -mt-8 relative z-10">
        <div className="flex items-baseline justify-center gap-1">
          <span className={`font-mono font-bold tracking-tight text-white ${dimensions.numSize}`}>
            {clamped.toFixed(2)}
          </span>
          <span className="font-mono text-slate-400 text-xs">/10</span>
        </div>
        <p
          className="text-xs font-medium tracking-wide mt-0.5"
          style={{ color: bandColor }}
        >
          {bandLabel}
        </p>
      </div>
    </div>
  );
};
