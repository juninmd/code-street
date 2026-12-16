import React from 'react';

const Sparkline = ({ data }) => {
    if (!data || data.length < 2) return <div className="ml-auto h-6 w-20 rounded bg-surface-muted" aria-hidden="true"></div>;

    // Determine trend
    const start = data[0];
    const end = data[data.length - 1];
    const isPositive = end >= start;
    const color = isPositive ? '#059669' : '#dc2626'; // brand / down

    // Normalize
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;

    // Generate points for <polyline>
    const points = data.map((d, i) => {
        const x = (i / (data.length - 1)) * 100;
        // Invert Y because SVG 0 is top
        const y = 100 - ((d - min) / range) * 80 - 10; // Keep 10% padding
        return `${x},${y}`;
    }).join(' ');

    // Fill area (optional, let's keep it simple line for now)

    return (
        <div className="flex flex-col items-end">
             <svg width="80" height="24" viewBox="0 0 100 100" preserveAspectRatio="none" className="overflow-visible" aria-hidden="true">
                <polyline
                    fill="none"
                    stroke={color}
                    strokeWidth="2"
                    points={points}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                />
            </svg>
        </div>
    );
};

// Memoized: the board re-renders rows on every vote, but a row's history rarely changes.
export default React.memo(Sparkline);
