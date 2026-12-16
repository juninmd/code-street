import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useHref, useNavigate } from 'react-router-dom';
import { Plus, Sparkles, Zap, Share2, BarChart2, Crosshair, Building, TrendingUp, Cpu, RefreshCw, Inbox, Briefcase } from 'lucide-react';
import confetti from 'canvas-confetti';
import MarketHeatmap from '../components/MarketHeatmap';
import Sparkline from '../components/Sparkline';
import ETFDashboard from '../components/ETFDashboard';
import { addToPortfolio } from '../utils/portfolio';
import { triggerHaptic } from '../utils/haptics';

// Dialogs only download when they are opened.
const MarketInsider = lazy(() => import('../components/MarketInsider'));
const ShareBountyModal = lazy(() => import('../components/ShareBountyModal'));
const SniperMode = lazy(() => import('../components/SniperMode'));
const QuantumTradeModal = lazy(() => import('../components/QuantumTradeModal'));
const IPOLaunch = lazy(() => import('../components/IPOLaunch'));

const CATEGORIES = ['All', 'Frontend', 'Backend', 'Mobile', 'AI', 'Design'];

const TICKER_TONES = {
  ai: 'bg-indigo-600',
  mobile: 'bg-purple-600',
  frontend: 'bg-emerald-600',
  backend: 'bg-blue-600',
  design: 'bg-pink-600',
};

const inputClass = 'mt-1 block w-full h-11 rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink shadow-sm placeholder:text-ink-subtle focus:border-brand focus:ring-2 focus:ring-emerald-500/30 focus:outline-none';
const labelClass = 'block text-sm font-medium text-ink-muted';
const toolButtonClass = 'inline-flex shrink-0 items-center gap-2 h-11 px-3.5 rounded-xl text-sm font-medium bg-surface text-ink-muted ring-1 ring-line hover:text-ink hover:ring-line-strong hover:bg-surface-muted transition-colors';

const money = (value, digits = 0) =>
  `$${(value || 0).toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

const StatTile = ({ label, value, accent = false }) => (
  <div>
    <p className={`text-sm font-medium ${accent ? 'text-amber-200' : 'text-emerald-100/90'}`}>{label}</p>
    <p className={`mt-1 text-3xl sm:text-4xl font-bold tracking-tight tabular-nums ${accent ? 'text-amber-300' : 'text-white'}`}>{value}</p>
  </div>
);

const SkeletonRows = () => (
  <div className="divide-y divide-line" aria-hidden="true">
    {Array.from({ length: 6 }, (_, i) => (
      <div key={i} className="flex items-center gap-4 px-4 sm:px-6 py-4 animate-pulse motion-reduce:animate-none">
        <div className="h-7 w-14 rounded-md bg-line" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-2/5 rounded bg-line" />
          <div className="h-3 w-3/5 rounded bg-line/70" />
        </div>
        <div className="h-4 w-16 rounded bg-line" />
      </div>
    ))}
  </div>
);

const Board = () => {
  const navigate = useNavigate();
  // One href lookup for the whole table: a router <Link> per row cost ~15 ms per board render.
  const featureHrefBase = useHref('/feature');
  const openFeature = (e, id) => {
    e.stopPropagation();
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // let the browser open a new tab
    e.preventDefault();
    navigate(`/feature/${id}`);
  };
  const [showInsider, setShowInsider] = useState(false);
  const [isSniperMode, setIsSniperMode] = useState(false);
  const [isQuantumMode, setIsQuantumMode] = useState(false);
  const [shareModalFeature, setShareModalFeature] = useState(null);
  const [features, setFeatures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('value'); // Default to value for bounties
  const [showForm, setShowForm] = useState(false);
  const [newFeature, setNewFeature] = useState({ title: '', description: '', category: 'Frontend', deadline: '', ticker: '' });
  const [initialPledge, setInitialPledge] = useState('');
  const [projRevenue, setProjRevenue] = useState('');
  const [stats, setStats] = useState({ total_payout: 0, active_bounty: 0 });
  const [submitting, setSubmitting] = useState(false);
  const [launchedFeature, setLaunchedFeature] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const showToast = (message) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  };

  const fetchStats = useCallback(async () => {
      try {
          const res = await fetch('/api/stats');
          const json = await res.json();
          setStats(json);
      } catch (err) {
          console.error(err);
      }
  }, []);

  const fetchFeatures = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      let url = '/api/features';
      if (selectedCategory !== 'All') {
        url += `?category=${selectedCategory.toLowerCase()}`;
      }
      const res = await fetch(url);
      const json = await res.json();
      setFeatures(json.data || []);
    } catch (err) {
      console.error(err);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory]);

  useEffect(() => {
    fetchFeatures();
    fetchStats();
  }, [fetchFeatures, fetchStats]);

  // Sorting a copy keeps state immutable and only re-runs when the list or the sort changes.
  const sortedFeatures = useMemo(() => [...features].sort((a, b) => {
    if (sortBy === 'value') return (b.pledged_amount || 0) - (a.pledged_amount || 0) || b.votes - a.votes;
    return b.votes - a.votes || (b.pledged_amount || 0) - (a.pledged_amount || 0);
  }), [features, sortBy]);

  const simulateAiEstimation = () => {
      const text = newFeature.description || '';
      const title = newFeature.title || '';
      let estimate = 50; // Base cost
      estimate += text.length * 0.1; // Complexity factor

      const keywords = ['AI', 'Mobile', 'Crypto', 'Data', 'Blockchain', '3D', 'App'];
      keywords.forEach(k => {
          if ((title + text).toLowerCase().includes(k.toLowerCase())) estimate += 200;
      });

      setInitialPledge(Math.ceil(estimate).toString());
  };

  const handleVote = async (e, id) => {
    e.preventDefault(); // Prevent navigation
    e.stopPropagation();
    triggerHaptic('click');

    // Use current_price from features list or default to 1
    const feat = features.find(f => f.id === id);
    addToPortfolio(id, 0, feat ? feat.current_price : 1);

    showToast('Added to Watchlist');

    // Celebration
    confetti({
        particleCount: 30,
        startVelocity: 15,
        spread: 360,
        origin: {
            x: e.clientX / window.innerWidth,
            y: e.clientY / window.innerHeight
        },
        colors: ['#10B981', '#34D399', '#059669'], // Emerald shades
        disableForReducedMotion: true,
    });

    // Optimistic UI
    setFeatures(prev => prev.map(f => f.id === id ? { ...f, votes: f.votes + 1 } : f));

    try {
      await fetch(`/api/features/${id}/vote`, { method: 'POST' });
    } catch (err) {
      setFeatures(prev => prev.map(f => f.id === id ? { ...f, votes: f.votes - 1 } : f));
    }
  };

  const handleBoost = async (e, id) => {
      e.preventDefault();
      e.stopPropagation();
      triggerHaptic('notification');

      // Simulation of payment
      if(!window.confirm("Boost this bounty for $10? This makes it stick to the top!")) return;

      try {
          const res = await fetch(`/api/features/${id}/boost`, { method: 'POST' });
          if(res.ok) {
              confetti({
                  particleCount: 150,
                  spread: 60,
                  colors: ['#FFD700', '#FDB931'], // Gold
                  disableForReducedMotion: true,
              });
              // Optimistic update
              setFeatures(prev => prev.map(f => f.id === id ? { ...f, is_boosted: 1 } : f));
              // Refresh to get correct order
              fetchFeatures();
              fetchStats(); // Update revenue
          }
      } catch (err) {
          alert("Failed to boost");
      }
  };

  const handlePanic = async (e, id) => {
      e.preventDefault();
      e.stopPropagation();
      triggerHaptic('notification');

      if(!window.confirm("PANIC MODE: Extend deadline by 24h for $5 fee?")) return;

      try {
          const res = await fetch(`/api/features/${id}/panic`, { method: 'POST' });
          if(res.ok) {
              const json = await res.json();
              confetti({
                  particleCount: 50,
                  spread: 180,
                  colors: ['#EF4444', '#F87171'], // Red
                  disableForReducedMotion: true,
              });
              // Optimistic update
              setFeatures(prev => prev.map(f => f.id === id ? {
                  ...f,
                  deadline: json.new_deadline,
                  pledged_amount: (f.pledged_amount || 0) + 5
              } : f));
              fetchStats();
          }
      } catch (err) {
          alert("Panic failed. You are doomed.");
      }
  };

  const handleMysteryBounty = () => {
      const available = features.filter(f => f.status === 'under_review' || f.status === 'planned');
      if (available.length === 0) return;

      const random = available[Math.floor(Math.random() * available.length)];

      confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#FFD700', '#FFA500'], // Gold colors
          disableForReducedMotion: true,
      });

      setTimeout(() => {
          navigate(`/feature/${random.id}`);
      }, 800);
  };

  const handleReferral = () => {
      triggerHaptic('success');
      // Simulation of referral link generation
      const code = Math.random().toString(36).substring(7).toUpperCase();
      navigator.clipboard.writeText(`https://codebounty.app?ref=${code}`);

      confetti({
          particleCount: 50,
          spread: 40,
          origin: { x: 0.9, y: 0.1 },
          colors: ['#A855F7', '#D8B4FE'], // Purple
          disableForReducedMotion: true,
      });

      alert(`Link copied! Share to earn 1% commissions.\nRef Code: ${code}`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newFeature.title.trim()) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/features', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            ...newFeature,
            description: newFeature.description + (projRevenue ? `\n\n[Proj. Revenue: $${projRevenue}/mo]` : ''),
            category: newFeature.category.toLowerCase(),
            initial_pledge: initialPledge,
            ticker: newFeature.ticker ? newFeature.ticker.toUpperCase() : undefined
        }),
      });
      const json = await res.json();
      // If the current view matches the new feature's category, prepend it
      if (selectedCategory === 'All' || selectedCategory.toLowerCase() === json.data.category) {
          setFeatures(prev => [json.data, ...prev]);
      }
      setNewFeature({ title: '', description: '', category: 'Frontend', deadline: '', ticker: '' });
      setInitialPledge('');
      setProjRevenue('');
      setShowForm(false);
      fetchStats();

      triggerHaptic('success');
      // IPO Celebration
      confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#10B981', '#34D399', '#059669'], // Emerald shades
          disableForReducedMotion: true,
      });
      setLaunchedFeature(json.data);
    } catch (err) {
      alert('Error creating IPO');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Global Stats Banner */}
      <section aria-label="Market totals" className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-800 via-emerald-900 to-night p-6 sm:p-8 text-white shadow-raised">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-emerald-400/20 blur-3xl" aria-hidden="true" />
        <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
            <StatTile label="Market Volume (Paid Out)" value={money(stats.total_payout)} />
            <StatTile label="Active Bounty Pool" value={money(stats.active_bounty)} />
            <StatTile label="Platform Revenue" value={money(stats.platform_revenue, 2)} accent />
        </div>
      </section>

      <ETFDashboard />

      <MarketHeatmap features={features} />

      <section aria-labelledby="market-overview-title" className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h1 id="market-overview-title" className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">Market Overview</h1>
            <p className="mt-1 text-ink-muted">Trade, Invest, and Launch new Software IPOs.</p>
          </div>
          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            aria-expanded={showForm}
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl text-sm font-semibold text-white bg-brand hover:bg-brand-strong shadow-sm shadow-emerald-600/30 transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            File IPO (S-1)
          </button>
        </div>

        {/* Secondary tools: one row, scrolls sideways on small screens instead of wrapping into a wall of buttons */}
        <div className="-mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto">
          <div className="flex gap-2 w-max sm:w-auto sm:flex-wrap" role="group" aria-label="Trading tools">
            <button type="button" onClick={() => setShowInsider(true)} className={toolButtonClass}>
              <BarChart2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              Insider Intel
            </button>
            <button type="button" onClick={() => setIsSniperMode(true)} className={toolButtonClass}>
              <Crosshair className="w-4 h-4 text-red-600" aria-hidden="true" />
              Sniper Mode
            </button>
            <button type="button" onClick={() => setIsQuantumMode(true)} className={toolButtonClass}>
              <Cpu className="w-4 h-4 text-indigo-600" aria-hidden="true" />
              Quantum Algo
            </button>
            <button type="button" onClick={handleMysteryBounty} className={toolButtonClass}>
              <Sparkles className="w-4 h-4 text-amber-500" aria-hidden="true" />
              Mystery Bounty
            </button>
            <button type="button" onClick={handleReferral} className={toolButtonClass}>
              <Share2 className="w-4 h-4 text-purple-600" aria-hidden="true" />
              Refer &amp; Earn
            </button>
          </div>
        </div>

        <Suspense fallback={null}>
          {showInsider && <MarketInsider features={features} onClose={() => setShowInsider(false)} />}
          {isSniperMode && <SniperMode features={features} onClose={() => setIsSniperMode(false)} />}
          {isQuantumMode && <QuantumTradeModal onClose={() => { setIsQuantumMode(false); fetchFeatures(); fetchStats(); }} />}
          {shareModalFeature && <ShareBountyModal feature={shareModalFeature} onClose={() => setShareModalFeature(null)} />}
          {launchedFeature && <IPOLaunch feature={launchedFeature} onClose={() => setLaunchedFeature(null)} />}
        </Suspense>

        {/* Suggestion Form */}
        {showForm && (
          <div className="bg-surface p-5 sm:p-6 rounded-card shadow-card ring-1 ring-line animate-fade-in-down">
            <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
              <h3 className="text-lg font-semibold text-ink flex items-center gap-2">
                  <Building className="w-5 h-5 text-ink-subtle" aria-hidden="true" />
                  File IPO (S-1 Registration)
              </h3>
              <span className="text-xs text-ink-subtle font-mono rounded-md ring-1 ring-line px-2 py-1">SEC Form 424B4</span>
            </div>
            <div className="text-sm text-ink-muted mb-6 bg-blue-50 p-4 rounded-xl ring-1 ring-blue-100 space-y-2">
               <p>
                 <strong className="text-ink">Investor Note:</strong> Filing an Initial Project Offering (IPO) lists a new asset on the CodeStreet exchange.
                 Set your initial valuation carefully to attract early backers.
               </p>
               <p className="font-semibold text-down">Listing Fee: $50.00 (Deducted from seed capital)</p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                  <label htmlFor="ipo-title" className={labelClass}>Project Name</label>
                  <input
                      id="ipo-title"
                      type="text"
                      required
                      className={inputClass}
                      placeholder="e.g. CodeStreet"
                      value={newFeature.title}
                      onChange={e => setNewFeature({...newFeature, title: e.target.value})}
                  />
                  </div>
                  <div>
                  <label htmlFor="ipo-ticker" className={labelClass}>Ticker Symbol (Optional)</label>
                  <input
                      id="ipo-ticker"
                      type="text"
                      maxLength={4}
                      className={`${inputClass} uppercase font-mono`}
                      placeholder="CODE"
                      value={newFeature.ticker}
                      onChange={e => setNewFeature({...newFeature, ticker: e.target.value.toUpperCase()})}
                  />
                  </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label htmlFor="ipo-sector" className={labelClass}>Sector</label>
                    <select
                        id="ipo-sector"
                        className={inputClass}
                        value={newFeature.category}
                        onChange={e => setNewFeature({...newFeature, category: e.target.value})}
                    >
                        {CATEGORIES.filter(c => c !== 'All').map(c => (
                            <option key={c} value={c}>{c}</option>
                        ))}
                    </select>
                </div>

                 <div>
                    <label htmlFor="deadline" className={labelClass}>Deadline</label>
                    <input
                        id="deadline"
                        type="datetime-local"
                        required
                        className={inputClass}
                        value={newFeature.deadline}
                        onChange={e => setNewFeature({...newFeature, deadline: e.target.value})}
                    />
                </div>
              </div>

              <div>
                <label htmlFor="ipo-description" className={labelClass}>Description</label>
                <textarea
                  id="ipo-description"
                  className={`${inputClass} h-auto py-2`}
                  rows={3}
                  placeholder="Definition of Done..."
                  value={newFeature.description}
                  onChange={e => setNewFeature({...newFeature, description: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label htmlFor="ipo-revenue" className={labelClass}>Projected Monthly Revenue ($)</label>
                    <input
                        id="ipo-revenue"
                        type="number"
                        min="0"
                        className={inputClass}
                        placeholder="e.g. 5000"
                        value={projRevenue}
                        onChange={e => setProjRevenue(e.target.value)}
                    />
                </div>

                <div>
                    <label htmlFor="ipo-seed" className={labelClass}>Initial Seed Capital ($)</label>
                    <div className="mt-1 flex rounded-lg shadow-sm">
                        <div className="relative flex-grow focus-within:z-10">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <span className="text-ink-subtle text-sm">$</span>
                            </div>
                            <input
                            id="ipo-seed"
                            type="number"
                            min="0"
                            className="block w-full h-11 rounded-l-lg border border-line-strong bg-surface pl-7 pr-3 text-sm text-ink focus:border-brand focus:ring-2 focus:ring-emerald-500/30 focus:outline-none"
                            placeholder="0"
                            value={initialPledge}
                            onChange={e => setInitialPledge(e.target.value)}
                            />
                        </div>
                        <button
                            type="button"
                            onClick={simulateAiEstimation}
                            className="-ml-px inline-flex items-center gap-2 h-11 px-3 sm:px-4 rounded-r-lg border border-line-strong bg-surface-muted text-sm font-medium text-ink-muted hover:bg-line"
                        >
                            <Sparkles className="h-4 w-4 text-purple-500" aria-hidden="true" />
                            <span>Ask AI Valuation</span>
                        </button>
                    </div>
                    <p className="mt-1 text-xs text-ink-subtle">
                        Est. Valuation: <span className="font-semibold text-up">${((parseFloat(initialPledge) || 0) * 100).toLocaleString()}</span>
                    </p>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-4 border-t border-line">
                  <button
                      type="button"
                      onClick={() => setShowForm(false)}
                      className="h-11 px-4 text-sm font-medium text-ink-muted bg-surface rounded-xl ring-1 ring-line-strong hover:bg-surface-muted"
                  >
                      Withdraw Filing
                  </button>
                  <button
                      type="submit"
                      disabled={submitting}
                      className="h-11 px-5 text-sm font-semibold text-white bg-brand rounded-xl hover:bg-brand-strong disabled:opacity-50 inline-flex items-center justify-center gap-2 transition-colors"
                  >
                      {submitting ? 'Underwriting...' : 'List on Exchange'}
                      <TrendingUp className="w-4 h-4" aria-hidden="true" />
                  </button>
              </div>
            </form>
          </div>
        )}

        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
            {/* Category filters */}
            <div className="-mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto">
              <div className="inline-flex gap-1 rounded-xl bg-surface-muted p-1 ring-1 ring-line" role="group" aria-label="Filter by sector">
                {CATEGORIES.map((cat) => (
                    <button
                    type="button"
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    aria-pressed={selectedCategory === cat}
                    className={`whitespace-nowrap h-9 px-3.5 rounded-lg text-sm font-medium transition-colors ${
                        selectedCategory === cat
                        ? 'bg-surface text-ink shadow-sm ring-1 ring-line'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                    >
                    {cat}
                    </button>
                ))}
              </div>
            </div>

            {/* Sort Control */}
            <div className="flex items-center gap-2 text-sm">
                <label htmlFor="board-sort" className="text-ink-subtle">Sort by</label>
                <select
                  id="board-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="h-9 rounded-lg border border-line-strong bg-surface pl-3 pr-8 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                >
                    <option value="value">Highest Bounty ($)</option>
                    <option value="votes">Most Voted</option>
                </select>
            </div>
        </div>

        {/* Feature List (Table View) */}
        <div className="bg-surface rounded-card shadow-card ring-1 ring-line overflow-hidden">
          {loading ? (
              <div role="status" aria-live="polite">
                <span className="sr-only">Loading Market Data...</span>
                <SkeletonRows />
              </div>
          ) : loadError ? (
              <div className="flex flex-col items-center text-center gap-3 px-6 py-14">
                <p className="font-semibold text-ink">Couldn&apos;t load market data</p>
                <p className="text-sm text-ink-muted">Check your connection and try again.</p>
                <button type="button" onClick={fetchFeatures} className="inline-flex items-center gap-2 h-11 px-4 rounded-xl text-sm font-semibold ring-1 ring-line-strong text-ink hover:bg-surface-muted">
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  Retry
                </button>
              </div>
          ) : features.length === 0 ? (
               <div className="flex flex-col items-center text-center gap-3 px-6 py-14">
                  <span className="grid place-items-center w-12 h-12 rounded-full bg-surface-muted text-ink-subtle" aria-hidden="true">
                    <Inbox className="w-6 h-6" />
                  </span>
                  <p className="text-ink-muted">No active IPOs in this sector.</p>
              </div>
          ) : (
          <div className="overflow-x-auto">
          <table className="min-w-full">
              <thead className="bg-surface-muted/70 border-b border-line">
              <tr className="text-left text-xs font-semibold text-ink-subtle">
                  <th scope="col" className="px-4 sm:px-6 py-3">Asset</th>
                  <th scope="col" className="hidden md:table-cell px-4 py-3">Sector</th>
                  <th scope="col" className="hidden sm:table-cell px-4 py-3 text-right">Trend</th>
                  <th scope="col" className="px-4 py-3 text-right">Price</th>
                  <th scope="col" className="hidden lg:table-cell px-4 py-3 text-right">Mkt Cap</th>
                  <th scope="col" className="hidden lg:table-cell px-4 py-3 text-right">Volume (Votes)</th>
                  <th scope="col" className="px-4 sm:px-6 py-3 text-right"><span className="sr-only sm:not-sr-only">Trade</span></th>
              </tr>
              </thead>
              <tbody className="divide-y divide-line">
              {sortedFeatures.map((feature) => {
                  const ticker = feature.ticker || feature.title.substring(0, 3).toUpperCase();
                  const change = feature.day_change || 0;
                  const price = feature.current_price || 1.00;
                  return (
                  <tr
                      key={feature.id}
                      onClick={() => navigate(`/feature/${feature.id}`)}
                      className={`group cursor-pointer transition-colors hover:bg-surface-muted/60 ${feature.is_boosted ? 'bg-amber-50/60' : ''}`}
                  >
                      <td className="px-4 sm:px-6 py-3">
                          <div className="flex items-center gap-3 min-w-0">
                              <span className={`shrink-0 inline-flex h-7 min-w-14 px-1.5 items-center justify-center rounded-md text-xs font-semibold font-mono text-white ${TICKER_TONES[(feature.category || '').toLowerCase()] || 'bg-gray-600'}`}>
                                  {ticker}
                              </span>
                              <div className="flex flex-col min-w-0">
                                  <a
                                    href={`${featureHrefBase}/${feature.id}`}
                                    onClick={(e) => openFeature(e, feature.id)}
                                    className="text-sm font-semibold text-ink line-clamp-1 group-hover:text-brand-strong"
                                  >
                                    {feature.title}
                                    {!!feature.is_boosted && <Zap className="inline w-3.5 h-3.5 ml-1 -mt-0.5 text-amber-500" aria-label="Boosted" />}
                                  </a>
                                  <span className="text-xs text-ink-subtle line-clamp-1 hidden sm:block">{feature.description}</span>
                              </div>
                          </div>
                      </td>
                      <td className="hidden md:table-cell px-4 py-3 whitespace-nowrap">
                          <span className="inline-flex px-2.5 py-0.5 text-xs font-medium rounded-full bg-surface-muted text-ink-muted capitalize">
                          {feature.category}
                          </span>
                      </td>
                      <td className="hidden sm:table-cell px-4 py-3 whitespace-nowrap text-right">
                          <Sparkline data={feature.sparkline_data} />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right font-mono">
                          <div className="text-sm font-semibold text-ink">
                              ${price.toFixed(2)}
                          </div>
                          <div className={`text-xs ${change >= 0 ? 'text-up' : 'text-down'}`}>
                             {change >= 0 ? '+' : ''}{change}%
                          </div>
                      </td>
                      <td className="hidden lg:table-cell px-4 py-3 whitespace-nowrap text-right text-sm text-ink font-mono font-medium">
                          ${((feature.votes * price).toLocaleString(undefined, { maximumFractionDigits: 0 }))}
                      </td>
                      <td className="hidden lg:table-cell px-4 py-3 whitespace-nowrap text-right text-sm text-ink-muted font-mono">
                          {feature.votes.toLocaleString()}
                      </td>
                      <td className="px-4 sm:px-6 py-3 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-1">
                              <button
                                  type="button"
                                  onClick={(e) => handleVote(e, feature.id)}
                                  aria-label={`Buy ${ticker}`}
                                  className="h-11 sm:h-9 px-3.5 rounded-lg text-sm font-semibold text-brand-strong bg-brand-soft ring-1 ring-emerald-200 hover:bg-emerald-100 transition-colors"
                              >
                                  Buy
                              </button>
                               <button
                                  type="button"
                                  onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setShareModalFeature(feature);
                                  }}
                                  aria-label={`Share ${feature.title}`}
                                  className="grid place-items-center w-11 h-11 sm:w-9 sm:h-9 rounded-lg text-ink-subtle hover:text-ink hover:bg-surface-muted"
                              >
                                  <Share2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                          </div>
                      </td>
                  </tr>
                  );
              })}
              </tbody>
          </table>
          </div>
          )}
        </div>
      </section>

      <div role="status" aria-live="polite" className="fixed bottom-24 lg:bottom-6 right-4 z-50 pointer-events-none">
        {toast && (
          <div className="flex items-center gap-2 rounded-xl bg-night px-4 py-3 text-sm font-semibold text-white shadow-raised ring-1 ring-emerald-500/40 animate-fade-in-up">
            <Briefcase className="w-4 h-4 text-emerald-300" aria-hidden="true" />
            {toast}
          </div>
        )}
      </div>
    </div>
  );
};

export default Board;
