import React from 'react';

// Shown while a lazily loaded screen downloads. Mirrors a page header and two cards so the
// layout does not jump when the real content arrives.
const PageFallback = () => (
    <div role="status" aria-live="polite" className="space-y-6 animate-pulse motion-reduce:animate-none">
        <span className="sr-only">Loading…</span>
        <div className="space-y-2">
            <div className="h-7 w-56 rounded-lg bg-line" />
            <div className="h-4 w-80 max-w-full rounded bg-line/70" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
                <div key={i} className="h-24 rounded-card bg-surface ring-1 ring-line" />
            ))}
        </div>
        <div className="h-64 rounded-card bg-surface ring-1 ring-line" />
    </div>
);

export default PageFallback;
