import React, { useEffect, useState, useRef } from 'react';
import confetti from 'canvas-confetti';
import { DollarSign, X } from 'lucide-react';
import usePolling from '../hooks/usePolling';

const WhaleAlert = () => {
    const [alert, setAlert] = useState(null);
    const lastPledgeIdRef = useRef(0);

    // Initial fetch to set baseline
    useEffect(() => {
        const fetchInitial = async () => {
            try {
                const res = await fetch('/api/pledges/recent');
                const json = await res.json();
                if (json.data && json.data.length > 0) {
                    lastPledgeIdRef.current = json.data[0].id;
                }
            } catch (err) {
                console.error("Initial pledge fetch failed", err);
            }
        };
        fetchInitial();
    }, []);

    // Polling (paused while the tab is hidden)
    usePolling(async () => {
        try {
            const res = await fetch('/api/pledges/recent');
            const json = await res.json();
            const pledges = json.data || [];

            if (pledges.length === 0) return;

            const newPledges = pledges.filter(p => p.id > lastPledgeIdRef.current);
            if (newPledges.length > 0) {
                // Update baseline to the newest one
                lastPledgeIdRef.current = newPledges[0].id;

                // Find the most significant whale in this batch
                const whale = newPledges.find(p => p.amount >= 50);
                if (whale) {
                    setAlert(whale);
                    triggerConfetti();

                    // Auto dismiss
                    setTimeout(() => setAlert(null), 8000);
                }
            }
        } catch (err) {
            console.error("Polling failed", err);
        }
    }, 10000, { immediate: false });

    const triggerConfetti = () => {
        const duration = 3000;
        const animationEnd = Date.now() + duration;
        const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 100, disableForReducedMotion: true };

        const randomInRange = (min, max) => Math.random() * (max - min) + min;

        const interval = setInterval(function() {
            const timeLeft = animationEnd - Date.now();

            if (timeLeft <= 0) {
                return clearInterval(interval);
            }

            const particleCount = 50 * (timeLeft / duration);
            confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } }));
            confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } }));
        }, 250);
    };

    if (!alert) return null;

    return (
        <div role="status" aria-live="polite" className="fixed bottom-24 lg:bottom-6 inset-x-4 sm:inset-x-auto sm:left-6 z-50 animate-fade-in-up">
            <div className="bg-night text-white p-4 rounded-2xl shadow-raised ring-1 ring-emerald-500/40 flex items-center gap-4 sm:w-96">
                <div className="shrink-0 grid place-items-center w-12 h-12 rounded-full bg-emerald-500/15 text-emerald-300">
                    <DollarSign className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-emerald-300">Whale alert</h4>
                    <p className="text-sm text-gray-200">
                        Someone just dropped <span className="text-white font-semibold">${alert.amount}</span> on &ldquo;{alert.title}&rdquo;!
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setAlert(null)}
                    aria-label="Dismiss"
                    className="-m-2 grid place-items-center w-11 h-11 rounded-full text-gray-400 hover:text-white hover:bg-white/10"
                >
                    <X className="w-4 h-4" aria-hidden="true" />
                </button>
            </div>
        </div>
    );
};

export default WhaleAlert;
