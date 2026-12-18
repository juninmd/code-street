import React, { useState, useEffect } from 'react';
import { ArrowUpRight, ArrowDownRight, Layers, Briefcase, X } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';
import { getCashBalance } from '../utils/portfolio';

export default function ETFDashboard() {
    const [etfs, setEtfs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [investAmount, setInvestAmount] = useState('');
    const [selectedCategory, setSelectedCategory] = useState(null);

    useEffect(() => {
        fetchEtfs();
    }, []);

    const fetchEtfs = async () => {
        try {
            const res = await fetch('/api/etfs');
            const json = await res.json();
            setEtfs(json.data || []);
            setLoading(false);
        } catch (error) {
            console.error('Error fetching ETFs:', error);
            setLoading(false);
        }
    };

    const handleInvest = async (category) => {
        const amount = parseFloat(investAmount);
        if (isNaN(amount) || amount <= 0) return alert('Enter a valid amount');

        // Deduct from local cash
        const currentCash = getCashBalance();
        if (amount > currentCash) {
            alert('Insufficient funds in portfolio.');
            return;
        }

        try {
            const res = await fetch('/api/etfs/buy', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ category, amount, is_dark_pool: false })
            });
            const data = await res.json();
            if (data.success) {
                localStorage.setItem('cash_balance', (currentCash - amount).toFixed(2));

                // Add ETF to portfolio locally
                let portfolio = JSON.parse(localStorage.getItem('my_portfolio') || '[]');
                const etfId = `etf-${category}`;
                const existing = portfolio.find(p => p.id === etfId);
                const etfData = etfs.find(e => e.category === category);

                if (existing) {
                    existing.shares += amount; // abstract shares
                } else {
                    portfolio.push({
                        id: etfId,
                        title: `${category.toUpperCase()} Index Fund`,
                        ticker: etfData?.ticker || 'IDX',
                        shares: amount,
                        avgPrice: 1.0, // Abstract price
                        type: 'etf'
                    });
                }
                localStorage.setItem('my_portfolio', JSON.stringify(portfolio));

                triggerHaptic('success');
                alert(`Successfully invested $${amount} into ${category} Index!`);
                setInvestAmount('');
                setSelectedCategory(null);
                fetchEtfs(); // refresh data
            } else {
                alert(data.error);
            }
        } catch (error) {
            alert('Failed to invest in ETF');
        }
    };

    return (
        <section aria-labelledby="etf-title" className="rounded-3xl bg-night p-5 sm:p-6 ring-1 ring-night-line shadow-raised">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
                <h2 id="etf-title" className="flex items-center gap-2 text-lg font-semibold text-white">
                    <Layers className="text-indigo-300 w-5 h-5" aria-hidden="true" />
                    Market Indexes (ETFs)
                </h2>
                <span className="text-sm text-gray-400">Diversify your portfolio</span>
            </div>

            {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-hidden="true">
                    {[0, 1].map((i) => (
                        <div key={i} className="h-44 rounded-2xl bg-night-raised ring-1 ring-night-line animate-pulse motion-reduce:animate-none" />
                    ))}
                </div>
            ) : etfs.length === 0 ? (
                <p className="text-gray-400 text-sm py-2">No active features available to form market indexes yet.</p>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {etfs.map(etf => {
                    const up = etf.day_change >= 0;
                    return (
                    <article key={etf.id} className="flex flex-col rounded-2xl bg-night-raised p-4 ring-1 ring-night-line hover:ring-indigo-400/40 transition-shadow">
                        <div className="flex justify-between items-start gap-3 mb-4">
                            <div className="min-w-0">
                                <div className="text-lg font-semibold font-mono text-white">${etf.ticker}</div>
                                <div className="text-sm text-gray-400 truncate">{etf.name}</div>
                            </div>
                            <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-sm font-medium ${up ? 'bg-emerald-400/10 text-emerald-300' : 'bg-rose-400/10 text-rose-300'}`}>
                                {up ? <ArrowUpRight className="w-4 h-4" aria-hidden="true" /> : <ArrowDownRight className="w-4 h-4" aria-hidden="true" />}
                                {Math.abs(etf.day_change)}%
                            </span>
                        </div>

                        <dl className="flex justify-between items-end mb-4">
                            <div>
                                <dt className="text-xs text-gray-400">Index Price</dt>
                                <dd className="text-2xl font-semibold text-white tabular-nums">${etf.current_price.toFixed(2)}</dd>
                            </div>
                            <div className="text-right">
                                <dt className="text-xs text-gray-400">AUM</dt>
                                <dd className="text-sm font-mono text-gray-200">${etf.volume.toFixed(2)}</dd>
                            </div>
                        </dl>

                        <div className="mt-auto">
                        {selectedCategory === etf.category ? (
                            <div className="flex gap-2">
                                <input
                                    type="number"
                                    placeholder="Amount $"
                                    aria-label={`Amount to invest in ${etf.name}`}
                                    autoFocus
                                    className="w-full min-w-0 h-11 bg-night border border-night-line rounded-xl px-3 text-sm text-white placeholder:text-gray-500 focus:border-indigo-400 focus:outline-none"
                                    value={investAmount}
                                    onChange={e => setInvestAmount(e.target.value)}
                                />
                                <button
                                    type="button"
                                    onClick={() => handleInvest(etf.category)}
                                    className="h-11 px-4 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-semibold"
                                >
                                    Buy
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSelectedCategory(null)}
                                    aria-label="Cancel"
                                    className="grid place-items-center w-11 h-11 shrink-0 rounded-xl text-gray-400 hover:text-white hover:bg-white/10"
                                >
                                    <X className="w-4 h-4" aria-hidden="true" />
                                </button>
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setSelectedCategory(etf.category)}
                                className="w-full h-11 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition-colors flex justify-center items-center gap-2"
                            >
                                <Briefcase className="w-4 h-4" aria-hidden="true" /> Invest in Index
                            </button>
                        )}
                        </div>
                    </article>
                    );
                })}
                </div>
            )}
        </section>
    );
}
