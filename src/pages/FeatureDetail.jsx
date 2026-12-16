import React, { Suspense, lazy, useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ChevronUp, ArrowLeft, MessageSquare, Send, DollarSign, Briefcase, Share2, FileText, X } from 'lucide-react';
import { format } from 'date-fns';
import confetti from 'canvas-confetti';
import PageFallback from '../components/PageFallback';
import ShareBountyModal from '../components/ShareBountyModal';
import AnalystRating from '../components/AnalystRating';
import PaymentModal from '../components/PaymentModal';
import OptionsChain from '../components/OptionsChain';
import HackerLeakModal from '../components/HackerLeakModal';

import { Terminal } from 'lucide-react';
import { addToPortfolio } from '../utils/portfolio';
import { triggerHaptic } from '../utils/haptics';
import { addXP } from '../utils/leveling';
import { adminFetch } from '../utils/adminFetch';

// The chart pulls in recharts (~250 kB); load it next to the page instead of blocking it.
const PriceChart = lazy(() => import('../components/PriceChart'));

const ORDER_FAILED = '⚠️ Order not filled. Try again.';

const FeatureDetail = () => {
    const handleXP = (amount) => {
        const { leveledUp, newLevel } = addXP(amount);
        if (leveledUp) {
            setTimeout(() => alert(`🎉 LEVEL UP! You reached Level ${newLevel}! 🎉`), 500);
        }
    };

  const { id } = useParams();
  const navigate = useNavigate();
  const [feature, setFeature] = useState(null);
  const [comments, setComments] = useState([]);
  const [history, setHistory] = useState([]);
  const [candlesticks, setCandlesticks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [pledgeAmount, setPledgeAmount] = useState('');
  const [isPledging, setIsPledging] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false); // Simple client-side toggle for demo
  const [showShareModal, setShowShareModal] = useState(false);
  const [showBusinessPlan, setShowBusinessPlan] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showHackerLeakModal, setShowHackerLeakModal] = useState(false);
  const [paymentType, setPaymentType] = useState('long');

  useEffect(() => {
    // Parallel fetch feature and comments
    const fetchData = async () => {
      try {
        setLoading(true);
        const [featRes, commRes, histRes, candleRes] = await Promise.all([
          fetch('/api/features'),
          fetch(`/api/features/${id}/comments`),
          fetch(`/api/features/${id}/history`),
          fetch(`/api/features/${id}/candlesticks?timeframe=minute`) // Use minute timeframe for high resolution testing
        ]);

        const featJson = await featRes.json();
        const commJson = await commRes.json();
        const histJson = await histRes.json();
        const candleJson = await candleRes.json();

        const found = featJson.data.find(f => f.id === parseInt(id));
        if (found) {
            setFeature(found);
        } else {
            // Handle 404
        }
        setComments(commJson.data);
        setHistory(histJson.data);
        setCandlesticks(candleJson.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const showToast = (msg) => {
      const div = document.createElement('div');
      div.className = 'fixed bottom-20 right-4 sm:bottom-4 bg-emerald-900 text-white px-4 py-2 rounded shadow-lg animate-fade-in-up z-50 text-sm font-bold flex items-center gap-2 border border-emerald-700';
      div.innerHTML = `<span>${msg}</span>`;
      document.body.appendChild(div);
      setTimeout(() => div.remove(), 3000);
  };

  const handleVote = async () => {
    if (!feature) return;
    triggerHaptic('notification');
    // For voting, we just add 0 shares to track it
    addToPortfolio(id, 0, feature.current_price || 0);
    showToast('💼 Added to Watchlist');
    // Optimistic
    setFeature({ ...feature, votes: feature.votes + 1 });
    try {
      await fetch(`/api/features/${id}/vote`, { method: 'POST' });
    } catch (err) {
       setFeature({ ...feature, votes: feature.votes - 1 });
    }
  };

  const handleStatusChange = async (newStatus) => {
      const previous = feature?.status;
      setFeature(prev => ({ ...prev, status: newStatus }));
      try {
          const res = await adminFetch(`/api/features/${id}/status`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: newStatus })
          });
          // Status é ação de admin: sem token válido o servidor recusa e a tela volta ao valor real.
          if (!res.ok) setFeature(prev => ({ ...prev, status: previous }));
      } catch(err) {
          console.error(err);
          setFeature(prev => ({ ...prev, status: previous }));
      }
  }

  const handleClaim = async () => {
      if (!window.confirm('Are you sure you want to claim this bounty? This will mark it as In Progress.')) return;

      // Save to local claims
      const myClaims = JSON.parse(localStorage.getItem('my_claims') || '[]');
      const featureId = parseInt(id);
      if (!myClaims.includes(featureId)) {
          myClaims.push(featureId);
          localStorage.setItem('my_claims', JSON.stringify(myClaims));
      }

      await handleStatusChange('in_progress');
  };

  const handleCommentSubmit = async (e) => {
      e.preventDefault();
      if (!newComment.trim()) return;

      try {
          const res = await fetch(`/api/features/${id}/comments`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ content: newComment })
          });
          const json = await res.json();
          // A rejected comment has no data: appending undefined would crash the comment list
          if (!res.ok || !json?.data) throw new Error(json?.error || `HTTP ${res.status}`);
          setComments(prev => [...prev, json.data]);
          setNewComment('');
      } catch(err) {
          console.error(err);
          showToast('⚠️ Comment not posted. Try again.');
      }
  }

    const handleShort = async (isDarkPool = false) => {
      if (!pledgeAmount || isNaN(pledgeAmount) || pledgeAmount <= 0) return;

      setIsPledging(true);
      try {
          const res = await fetch(`/api/features/${id}/short`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ amount: parseFloat(pledgeAmount), is_dark_pool: isDarkPool })
          });
          if (res.ok) {
              const shares = parseFloat(pledgeAmount) / (feature.current_price || 1);
              addToPortfolio(id, shares, feature.current_price || 1, 'short');
              showToast(`📉 Shorted ${shares.toFixed(2)} Shares!`);
              handleXP(20); // 20 XP for short trade
              triggerHaptic('success');

              setFeature(prev => ({ ...prev, short_amount: (prev.short_amount || 0) + parseFloat(pledgeAmount) }));

              setPledgeAmount('');
          } else {
              showToast(ORDER_FAILED);
          }
      } catch (err) {
          console.error(err);
          showToast(ORDER_FAILED);
      } finally {
          // The modal already shows "Payment Successful" with no close button: always dismiss it
          setShowPaymentModal(false);
          setIsPledging(false);
      }
  };

  const handlePledge = async (isDarkPool = false) => {
      if (!pledgeAmount || isNaN(pledgeAmount) || pledgeAmount <= 0) return;

      setIsPledging(true);
      try {
          const res = await fetch(`/api/features/${id}/pledge`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ amount: parseFloat(pledgeAmount), is_dark_pool: isDarkPool })
          });
          if (res.ok) {
              const shares = parseFloat(pledgeAmount) / (feature.current_price || 1);
              addToPortfolio(id, shares, feature.current_price || 1, 'long');
              showToast(`🚀 Bought ${shares.toFixed(2)} Shares!`);
              handleXP(20); // 20 XP for long trade
              triggerHaptic('success');

              confetti({
                  particleCount: 150,
                  spread: 100,
                  origin: { y: 0.6 },
                  colors: ['#10B981', '#FFD700'] // Emerald and Gold
              });
              setFeature(prev => ({ ...prev, pledged_amount: (prev.pledged_amount || 0) + parseFloat(pledgeAmount) }));

              // Optimistically update history (optional, or just refetch)
              const newPledge = {
                  id: Date.now(), // temporary ID
                  amount: parseFloat(pledgeAmount),
                  created_at: new Date().toISOString()
              };
              setHistory(prev => [...prev, newPledge]);

              setPledgeAmount('');
          } else {
              showToast(ORDER_FAILED);
          }
      } catch (err) {
          console.error(err);
          showToast(ORDER_FAILED);
      } finally {
          setShowPaymentModal(false);
          setIsPledging(false);
      }
  };

  if (loading) return <PageFallback />;
  if (!feature) return (
    <div className="max-w-md mx-auto text-center py-16 space-y-4">
      <p className="text-lg font-semibold text-ink">Feature not found.</p>
      <Link to="/" className="inline-flex items-center h-11 px-5 rounded-xl text-sm font-semibold text-white bg-brand hover:bg-brand-strong">Back to the exchange</Link>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto">
      <button type="button" onClick={() => navigate(-1)} className="mb-4 -ml-2 inline-flex items-center h-11 px-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors">
          <ArrowLeft className="w-4 h-4 mr-1" aria-hidden="true" /> Back
      </button>

      <div className="bg-surface rounded-card shadow-card ring-1 ring-line overflow-hidden mb-8">
          <div className="p-5 sm:p-8">
              <div className="flex items-start gap-4 sm:gap-6">
                  <button
                    onClick={handleVote}
                    aria-label={`Upvote ${feature.title}`}
                    className="flex-shrink-0 flex flex-col items-center justify-center w-14 h-18 sm:w-16 sm:h-20 bg-brand-soft rounded-xl ring-1 ring-emerald-200 text-brand-strong hover:ring-emerald-300 transition-colors group"
                  >
                    <ChevronUp className="w-6 h-6 group-hover:-translate-y-0.5 transition-transform" />
                    <span className="text-lg font-bold">{feature.votes}</span>
                  </button>
                  <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
                        <div className="flex flex-wrap items-center gap-3 min-w-0">
                            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">{feature.title}</h1>
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                    feature.status === 'live' ? 'bg-green-100 text-green-800' :
                                    feature.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800' :
                                    feature.status === 'planned' ? 'bg-blue-100 text-blue-800' :
                                    'bg-gray-100 text-gray-800'
                                }`}>
                                    {feature.status.replace('_', ' ')}
                            </span>
                        </div>
                        <button
                            onClick={() => setShowShareModal(true)}
                            type="button"
                            className="inline-flex items-center h-11 sm:h-9 px-3 rounded-lg ring-1 ring-emerald-200 text-sm font-semibold text-brand-strong bg-brand-soft hover:bg-emerald-100 transition-colors"
                        >
                            <Share2 className="w-4 h-4 mr-1.5" />
                            Share Asset Card
                        </button>
                      </div>
                      <p className="text-ink-muted text-base sm:text-lg leading-relaxed">{feature.description}</p>

                      {/* Wealth Tools */}
                      <div className="flex gap-2 mt-4 flex-wrap">
                        <button
                            onClick={() => setShowBusinessPlan(true)}
                            type="button"
                            className="inline-flex items-center h-11 px-4 rounded-xl ring-1 ring-line-strong text-sm font-medium text-ink bg-surface hover:bg-surface-muted"
                        >
                            <FileText className="w-4 h-4 mr-2 text-emerald-600" />
                            Generate Business Plan
                        </button>
                        <button
                            onClick={() => setShowHackerLeakModal(true)}
                            type="button"
                            className="inline-flex items-center h-11 px-4 rounded-xl text-sm font-semibold text-green-300 bg-night ring-1 ring-green-900/60 hover:bg-green-950 transition-colors"
                        >
                            <Terminal className="w-4 h-4 mr-2 text-green-500" />
                            Buy Insider Intel
                        </button>
                      </div>

                      {/* Analyst Rating */}
                      <AnalystRating title={feature.title} description={feature.description} currentPrice={feature.pledged_amount} />

                      {/* Price History Chart */}
                      <div className="mt-6">
                        <Suspense fallback={<div className="h-80 rounded-xl bg-surface-muted animate-pulse motion-reduce:animate-none" aria-hidden="true" />}>
                          <PriceChart history={history} candlesticks={candlesticks} />
                        </Suspense>
                      </div>

                      {/* Options Chain */}
                      <OptionsChain featureId={feature.id} currentPrice={feature.current_price} />

                      {/* Pledge/Buy Section */}
                      <div className="mt-6 p-5 bg-emerald-900 text-white border border-emerald-800 rounded-xl relative overflow-hidden">
                          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500 rounded-full mix-blend-overlay filter blur-3xl opacity-10 -mr-16 -mt-16 pointer-events-none"></div>

                          <div className="flex justify-between items-start mb-6">
                              <div>
                                  <p className="text-emerald-200 text-xs font-bold mb-1">Current Stock Price</p>
                                  <h3 className="text-4xl font-extrabold flex items-baseline">
                                      ${(feature.current_price || 1.00).toFixed(2)}
                                      <span className={`text-sm ml-2 font-mono ${(feature.day_change || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                          {(feature.day_change || 0) >= 0 ? '+' : ''}{(feature.day_change || 0)}%
                                      </span>
                                  </h3>
                              </div>
                              <div className="text-right flex flex-col items-end gap-2">
                                  <div>
                                      <p className="text-emerald-200 text-xs font-bold mb-1">Market Cap</p>
                                      <p className="text-xl font-bold font-mono">${(feature.pledged_amount || 0).toLocaleString()}</p>
                                  </div>
                                  <div>
                                      <p className="text-red-300 text-xs font-bold mb-1">Short Interest</p>
                                      <p className="text-md font-bold font-mono text-red-400">${(feature.short_amount || 0).toLocaleString()}</p>
                                  </div>
                              </div>
                          </div>

                          <form onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-3">
                              <div className="relative w-full">
                                  <label className="block text-xs font-bold text-emerald-300 uppercase mb-1">Investment Amount / Short Size</label>
                                  <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">$</span>
                                    <input
                                        type="number"
                                        min="1"
                                        step="1"
                                        value={pledgeAmount}
                                        onChange={(e) => setPledgeAmount(e.target.value)}
                                        placeholder="0.00"
                                        className="pl-7 pr-4 py-3 bg-emerald-950/50 border border-emerald-700 rounded-lg focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400 w-full outline-none text-white font-mono text-lg"
                                    />
                                  </div>
                              </div>
                              <div className="flex gap-3 mt-2">
                                  <button
                                      type="button"
                                      disabled={isPledging || !pledgeAmount}
                                      onClick={() => {
                                          if(pledgeAmount && !isNaN(pledgeAmount) && parseFloat(pledgeAmount) > 0) {
                                              setPaymentType('long');
                                              setShowPaymentModal(true);
                                          }
                                      }}
                                      className="flex-1 px-6 py-3 bg-emerald-500 text-white font-bold rounded-lg hover:bg-emerald-400 disabled:opacity-50 transition-colors shadow-lg shadow-emerald-900/50"
                                  >
                                      {isPledging && paymentType === 'long' ? 'Buying...' : 'Buy Shares'}
                                  </button>
                                  <button
                                      type="button"
                                      disabled={isPledging || !pledgeAmount}
                                      onClick={() => {
                                          if(pledgeAmount && !isNaN(pledgeAmount) && parseFloat(pledgeAmount) > 0) {
                                              setPaymentType('short');
                                              setShowPaymentModal(true);
                                          }
                                      }}
                                      className="flex-1 px-6 py-3 bg-red-500 text-white font-bold rounded-lg hover:bg-red-400 disabled:opacity-50 transition-colors shadow-lg shadow-red-900/50"
                                  >
                                      {isPledging && paymentType === 'short' ? 'Shorting...' : 'Short Sell'}
                                  </button>
                              </div>
                          </form>
                          {pledgeAmount && !isNaN(parseFloat(pledgeAmount)) && (
                              <p className="text-xs text-emerald-400 mt-2 text-right">
                                  ≈ {(parseFloat(pledgeAmount) / (feature.current_price || 1)).toFixed(2)} Shares
                              </p>
                          )}
                      </div>

                      {/* Developer Actions (Claim) */}
                      {(feature.status === 'under_review' || feature.status === 'planned') && (
                          <div className="mt-6 p-5 bg-gray-50 border border-gray-200 rounded-xl flex items-center justify-between">
                              <div>
                                  <h3 className="text-gray-900 font-bold flex items-center">
                                      <Briefcase className="w-5 h-5 mr-2 text-gray-500" />
                                      Developer Zone
                                  </h3>
                                  <p className="text-gray-500 text-sm mt-1">Ready to build this? Claim the bounty to start.</p>
                              </div>
                              <button
                                onClick={handleClaim}
                                className="px-5 py-2.5 bg-gray-900 text-white font-bold rounded-lg hover:bg-black transition-colors shadow-sm"
                              >
                                  Claim Bounty
                              </button>
                          </div>
                      )}

                      <div className="mt-6 pt-6 border-t border-gray-100 flex items-center justify-between">
                          <div className="text-sm text-gray-400">
                              {feature.category} &bull; Posted on {feature.created_at ? format(new Date(feature.created_at), 'MMM d, yyyy') : 'Recently'}
                          </div>
                          <button onClick={() => setIsAdmin(!isAdmin)} className="text-xs text-gray-300 hover:text-gray-500">
                              {isAdmin ? 'Exit Admin' : 'Admin'}
                          </button>
                      </div>

                      {isAdmin && (
                          <div className="mt-4 p-4 bg-gray-50 rounded border border-gray-200">
                              <span className="text-xs font-bold text-gray-500 block mb-2">Admin: Update Status</span>
                              <div className="flex gap-2">
                                  {['under_review', 'planned', 'in_progress', 'live'].map(s => (
                                      <button
                                        key={s}
                                        onClick={() => handleStatusChange(s)}
                                        className={`px-3 py-1 rounded text-xs font-medium border ${
                                            feature.status === s ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                                        }`}
                                      >
                                          {s.replace('_', ' ')}
                                      </button>
                                  ))}
                              </div>
                          </div>
                      )}
                  </div>
              </div>
          </div>
      </div>

      {showShareModal && <ShareBountyModal feature={feature} onClose={() => setShowShareModal(false)} />}

      {showPaymentModal && (
          <PaymentModal
            amount={parseFloat(pledgeAmount)}
            transactionType={paymentType}
            onConfirm={(isDarkPool) => paymentType === 'short' ? handleShort(isDarkPool) : handlePledge(isDarkPool)}
            onClose={() => setShowPaymentModal(false)}
          />
      )}

      {showHackerLeakModal && (
          <HackerLeakModal
              feature={feature}
              onClose={() => setShowHackerLeakModal(false)}
          />
      )}

      {/* Business Plan Modal */}
      {showBusinessPlan && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
             <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full overflow-hidden border border-emerald-100">
                <div className="bg-emerald-900 p-4 flex justify-between items-center text-white">
                    <h3 className="font-bold flex items-center gap-2">
                        <Briefcase className="w-5 h-5" />
                        Generated Business Plan
                    </h3>
                    <button onClick={() => setShowBusinessPlan(false)} className="hover:bg-emerald-800 p-1 rounded">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                <div className="p-6 space-y-6">
                    <div>
                        <h4 className="text-xs font-bold text-gray-400 mb-1">Executive Summary</h4>
                        <p className="text-gray-800 font-medium">{feature.description}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-100">
                            <h4 className="text-xs font-bold text-emerald-700 uppercase mb-1">Revenue Model</h4>
                            <p className="text-sm font-bold text-emerald-900">
                                {["SaaS Subscription", "Freemium", "Enterprise License", "Ads & Data"][feature.title.length % 4]}
                            </p>
                        </div>
                        <div className="p-3 bg-blue-50 rounded-lg border border-blue-100">
                            <h4 className="text-xs font-bold text-blue-700 uppercase mb-1">Est. ARR</h4>
                            <p className="text-sm font-bold text-blue-900">
                                ${(feature.pledged_amount * 120 + 5000).toLocaleString()}
                            </p>
                        </div>
                    </div>

                    <div>
                        <h4 className="text-xs font-bold text-gray-400 mb-1">Go-to-Market Strategy</h4>
                        <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                            <li>Launch MVP on CodeStreet Exchange.</li>
                            <li>Target early adopters in {feature.category} sector.</li>
                            <li>Leverage viral growth via referral incentives.</li>
                        </ul>
                    </div>

                    <div className="pt-4 border-t border-gray-100">
                        <button
                            onClick={() => {
                                alert("Business Plan exported to Clipboard!");
                                setShowBusinessPlan(false);
                            }}
                            className="w-full py-2 bg-gray-900 text-white rounded-lg font-bold hover:bg-black transition-colors"
                        >
                            Export to PDF (Premium)
                        </button>
                    </div>
                </div>
             </div>
        </div>
      )}

      {/* Comments Section */}
      <div className="max-w-2xl mx-auto">
          <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center">
              <MessageSquare className="w-5 h-5 mr-2 text-gray-400" />
              Comments ({comments.length})
          </h3>

          <div className="mb-8">
              <form onSubmit={handleCommentSubmit} className="relative">
                  <textarea
                    className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 sm:text-sm p-4 border pr-12"
                    rows={3}
                    placeholder="Ask questions or discuss implementation..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="absolute bottom-2 right-2 p-2 rounded-full bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                    disabled={!newComment.trim()}
                  >
                      <Send className="w-4 h-4" />
                  </button>
              </form>
          </div>

          <div className="space-y-6">
              {comments.map((comment) => (
                  <div key={comment.id} className="flex gap-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-500">
                          ?
                      </div>
                      <div className="flex-1 bg-white p-4 rounded-lg shadow-sm border border-gray-100">
                          <p className="text-gray-800 text-sm mb-2">{comment.content}</p>
                          <div className="text-xs text-gray-400">
                              {comment.created_at ? format(new Date(comment.created_at), 'MMM d, h:mm a') : 'Just now'}
                          </div>
                      </div>
                  </div>
              ))}
              {comments.length === 0 && (
                  <p className="text-center text-gray-400 text-sm">No comments yet. Be the first!</p>
              )}
          </div>
      </div>
    </div>
  );
};

export default FeatureDetail;
