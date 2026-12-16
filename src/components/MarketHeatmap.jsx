import React from 'react';
import { useNavigate } from 'react-router-dom';

const MarketHeatmap = ({ features = [] }) => {
  const navigate = useNavigate();

  // 1. Filter active features (ignore extremely small ones unless there are few)
  let activeFeatures = features
    .filter(f => f.status !== 'completed' && f.status !== 'rejected')
    .sort((a, b) => (b.pledged_amount || 0) - (a.pledged_amount || 0));

  // If we have too many, take top 25
  if (activeFeatures.length > 25) {
    activeFeatures = activeFeatures.slice(0, 25);
  }

  // Calculate Total Market Cap of displayed items
  const totalCap = activeFeatures.reduce((sum, f) => sum + (f.pledged_amount || 0), 0) || 1;

  if (activeFeatures.length === 0) return null;

  // Simulate "Heat" based on votes (momentum) relative to others; computed once, not per tile
  const maxVotes = Math.max(...activeFeatures.map(f => f.votes)) || 1;
  const getColor = (feature) => {
    const intensity = feature.votes / maxVotes;

    // Green shades for positive momentum; text color keeps AA contrast on each shade
    if (intensity > 0.8) return 'bg-emerald-400 text-emerald-950'; // Hot
    if (intensity > 0.6) return 'bg-emerald-500 text-emerald-950';
    if (intensity > 0.4) return 'bg-emerald-700 text-white';
    if (intensity > 0.2) return 'bg-emerald-800 text-white';
    return 'bg-slate-700 text-white'; // Cold
  };

  return (
    <section aria-labelledby="heatmap-title" className="bg-surface p-4 sm:p-5 rounded-card shadow-card ring-1 ring-line">
      <div className="flex flex-wrap justify-between items-baseline gap-2 mb-3">
          <h2 id="heatmap-title" className="text-base font-semibold text-ink flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true"></span>
            Live Market Map
          </h2>
          <span className="text-xs text-ink-subtle">Size = Market Cap • Color = Momentum</span>
      </div>

      {/* Grid Container */}
      <div className="flex flex-wrap content-start w-full h-48 sm:h-64 rounded-xl overflow-hidden bg-night p-1 gap-1">
        {activeFeatures.map((feature) => {
          // Calculate relative size
          const percent = ((feature.pledged_amount || 0) / totalCap) * 100;
          // Minimum visibility (1% or decent pixel width)
          const width = Math.max(percent, 2);
          const colorClass = getColor(feature);
          const label = `${feature.title}: $${(feature.pledged_amount || 0).toLocaleString()} • ${feature.votes} Votes`;

          return (
            <button
              type="button"
              key={feature.id}
              onClick={() => navigate(`/feature/${feature.id}`)}
              style={{
                width: `calc(${width}% - 4px)`,
                flexGrow: 1,
                minWidth: '44px'
              }}
              className={`
                relative flex flex-col items-center justify-center p-1 min-h-11
                hover:brightness-110 focus-visible:z-10
                rounded-md
                ${colorClass}
              `}
              title={label}
              aria-label={label}
            >
              <span className="font-semibold text-xs truncate w-full text-center leading-tight">
                {feature.ticker || feature.title.substring(0, 3).toUpperCase()}
              </span>
              {(feature.pledged_amount > 0) && (
                <span className="opacity-80 text-xs font-mono truncate hidden sm:block">
                    ${feature.pledged_amount < 1000 ? feature.pledged_amount : (feature.pledged_amount/1000).toFixed(1) + 'k'}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default MarketHeatmap;
