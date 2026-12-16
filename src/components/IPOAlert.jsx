import React, { useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import confetti from 'canvas-confetti';
import usePolling from '../hooks/usePolling';

const triggerNotification = () => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([100, 50, 100]);
    }

    // Small confetti burst
    confetti({
        particleCount: 50,
        spread: 60,
        origin: { x: 0.5, y: 0.1 },
        colors: ['#FFD700', '#FDB931'], // Gold
        disableForReducedMotion: true,
    });
};

const IPOAlert = () => {
    const lastTimestamp = useRef(Date.now());
    const [alert, setAlert] = useState(false);

    usePolling(async () => {
        try {
            const res = await fetch('/api/market/status');
            const json = await res.json();

            if (json.latest_ipo_timestamp > lastTimestamp.current) {
                lastTimestamp.current = json.latest_ipo_timestamp;
                setAlert(true);
                triggerNotification();
                setTimeout(() => setAlert(false), 5000);
            }
        } catch (err) {
            // Ignore errors
        }
    }, 10000, { immediate: false });

    if (!alert) return null;

    return (
        <div role="status" aria-live="polite" className="fixed top-20 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
            <div className="animate-bounce-in bg-amber-300 text-amber-950 px-5 py-3 rounded-full font-semibold shadow-raised ring-1 ring-amber-200 flex items-center gap-2">
                <Bell className="w-5 h-5 animate-swing" aria-hidden="true" />
                <span>New IPO just listed!</span>
            </div>
        </div>
    );
};

export default IPOAlert;
