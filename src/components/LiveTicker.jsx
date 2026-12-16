import React, { useMemo, useState } from 'react';
import { TrendingUp, TrendingDown, Radio } from 'lucide-react';
import usePolling from '../hooks/usePolling';

// Headlines that used to live in a second, separate ticker (NewsTicker). One ticker now shows both.
const STATIC_NEWS = [
    "BREAKING: 'Dark Mode' IPO Oversubscribed by 500%",
    'RUMOR: Admin planning 20% dividend payout next week',
    "WHALE ALERT: Unknown entity just pledged $500 to 'AI Chatbot'",
    "EARNINGS: 'Dev Tools' reports record engagement metrics",
];

const buildHeadlines = (data) => {
    if (data.length === 0) return ['MARKET OPEN: Awaiting initial public offerings...', ...STATIC_NEWS];
    const headlines = [];
    let top = data[0];
    for (const f of data) {
        if (f.votes * 10 + f.pledged_amount > top.votes * 10 + top.pledged_amount) top = f;
    }
    headlines.push(`BREAKING: ${top.title} hits record high volume!`);
    const mover = data.find((f) => f.day_change > 5);
    if (mover) headlines.push(`MARKET MOVER: ${mover.title} up ${mover.day_change.toFixed(1)}% in early trading.`);
    headlines.push('FED UPDATE: Interest rates on technical debt remain unchanged at 0%.');
    return [...headlines, ...STATIC_NEWS];
};

const buildItems = (features) => {
    const stocks = features.map((f) => ({
        type: 'stock',
        id: f.id,
        symbol: f.ticker || f.title.substring(0, 3).toUpperCase(),
        price: f.current_price || 1,
        change: f.day_change || 0,
    }));
    const n = stocks.length;
    const list = [{
        type: 'stock',
        id: 'index',
        symbol: 'MKT_IDX',
        price: n ? (stocks.reduce((acc, i) => acc + i.price, 0) / n) * 100 : 100,
        change: n ? stocks.reduce((acc, i) => acc + i.change, 0) / n : 0,
    }];
    const news = buildHeadlines(features);
    let newsIdx = 0;
    stocks.forEach((item, i) => {
        list.push(item);
        if (i % 3 === 0) {
            list.push({ type: 'news', text: news[newsIdx], id: `news-${newsIdx}` });
            newsIdx = (newsIdx + 1) % news.length;
        }
    });
    if (n === 0) news.forEach((text, i) => list.push({ type: 'news', text, id: `news-${i}` }));
    return list;
};

const TickerItem = ({ item }) => {
    if (item.type === 'news') {
        return (
            <span className="flex items-center gap-2 shrink-0 text-amber-300 font-medium">
                <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                {item.text}
            </span>
        );
    }
    const up = item.change >= 0;
    return (
        <span className="flex items-center gap-2 shrink-0">
            <span className="font-semibold text-gray-100">{item.symbol}</span>
            <span className="text-gray-300">${item.price.toFixed(2)}</span>
            <span className={`flex items-center gap-0.5 ${up ? 'text-emerald-400' : 'text-rose-400'}`}>
                {up ? <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" /> : <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />}
                {up ? '+' : '−'}{Math.abs(item.change).toFixed(1)}%
            </span>
        </span>
    );
};

const LiveTicker = () => {
    const [features, setFeatures] = useState(null);

    usePolling(async () => {
        try {
            const res = await fetch('/api/features');
            const json = await res.json();
            setFeatures(json.data || []);
        } catch (err) {
            console.error('Failed to fetch market data', err);
            setFeatures((prev) => prev || []);
        }
    }, 10000);

    const items = useMemo(() => (features ? buildItems(features) : []), [features]);

    return (
        <div
            role="region"
            aria-label="Market ticker"
            className="relative flex items-center h-9 w-full overflow-hidden bg-night text-xs font-mono text-gray-300 border-b border-night-line motion-reduce:overflow-x-auto"
        >
            <div className="absolute inset-y-0 left-0 z-10 flex items-center gap-2 pl-3 pr-4 bg-night text-emerald-400 font-semibold font-sans shadow-[8px_0_12px_-4px_var(--color-night)]">
                <span className="relative flex w-2 h-2" aria-hidden="true">
                    <span className="absolute inline-flex w-full h-full rounded-full bg-emerald-400 opacity-60 animate-ping motion-reduce:hidden" />
                    <span className="relative inline-flex w-2 h-2 rounded-full bg-emerald-400" />
                </span>
                Live
            </div>

            {features && (
                <div className="flex w-max pl-20 animate-marquee hover:[animation-play-state:paused] motion-reduce:animate-none">
                    {/* The list is rendered twice so the -50% marquee loops seamlessly. */}
                    {[0, 1].map((copy) => (
                        <div key={copy} className="flex items-center gap-8 pr-8 whitespace-nowrap" aria-hidden={copy === 1 ? 'true' : undefined}>
                            {items.map((item, idx) => <TickerItem key={idx} item={item} />)}
                        </div>
                    ))}
                </div>
            )}

            <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-night to-transparent" aria-hidden="true" />
        </div>
    );
};

export default LiveTicker;
