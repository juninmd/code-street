import React, { useState } from 'react';
import { DollarSign, X } from 'lucide-react';
import confetti from 'canvas-confetti';
import { getPortfolio } from '../utils/portfolio';
import { triggerHaptic } from '../utils/haptics';
import usePolling from '../hooks/usePolling';

const DividendAlert = () => {
  const [notification, setNotification] = useState(null);

  const checkDividends = async () => {
    try {
      const res = await fetch('/api/market/dividends');
      if (!res.ok) return;
      const json = await res.json();
      const latest = json.data && json.data.length > 0 ? json.data[0] : null;

      if (!latest) return;

      const lastSeen = localStorage.getItem('last_dividend_id');
      if (!lastSeen || parseInt(lastSeen) < latest.id) {
          // New Dividend Found!
          processDividend(latest);
      }
    } catch (err) {
      // Silent fail
    }
  };

  const processDividend = (dividend) => {
      const portfolio = getPortfolio();
      const totalShares = portfolio.reduce((acc, curr) => acc + (curr.shares || 0), 0);

      if (totalShares > 0) {
          const payout = totalShares * dividend.amount_per_share;

          // Update Cash Balance
          const currentCash = parseFloat(localStorage.getItem('cash_balance') || '0');
          const newCash = currentCash + payout;
          localStorage.setItem('cash_balance', newCash.toString());

          // Show Notification
          setNotification({
              amount: payout,
              perShare: dividend.amount_per_share
          });

          // Effects
          triggerHaptic('success');
          confetti({
              particleCount: 100,
              spread: 70,
              origin: { y: 0.6 },
              colors: ['#10B981', '#FFD700']
          });

          // Play sound (optional, skipping for simplicity)
      }

      // Mark as seen
      localStorage.setItem('last_dividend_id', dividend.id.toString());
  };

  // Check immediately, then every 30s while the tab is visible
  usePolling(checkDividends, 30000);

  if (!notification) return null;

  return (
    <div role="status" aria-live="polite" className="fixed top-4 inset-x-4 sm:inset-x-auto sm:right-4 z-50 animate-fade-in-down">
      <div className="bg-surface rounded-2xl shadow-raised ring-1 ring-line p-4 sm:w-96 flex items-start gap-3">
        <div className="shrink-0 grid place-items-center w-10 h-10 rounded-full bg-brand-soft text-brand-strong">
            <DollarSign className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
            <h4 className="text-sm font-semibold text-ink">Dividend Payout Received!</h4>
            <p className="text-sm text-ink-muted mt-1">
                You received <span className="font-semibold text-up">${notification.amount.toFixed(2)}</span> based on your holdings.
            </p>
            <p className="text-xs text-ink-subtle mt-1">
                Rate: ${notification.perShare.toFixed(2)} / share
            </p>
        </div>
        <button
            type="button"
            onClick={() => setNotification(null)}
            aria-label="Dismiss"
            className="-m-2 grid place-items-center w-11 h-11 rounded-full text-ink-subtle hover:text-ink hover:bg-surface-muted"
        >
            <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

export default DividendAlert;
