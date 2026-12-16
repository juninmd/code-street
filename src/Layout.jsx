import React, { useState, useEffect, useRef, useCallback } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Mic, MessageSquare, Map, PartyPopper, Briefcase, Download, X, PieChart, AlertCircle, User,
  Activity, Brain, Building2, Crown, Rocket, Globe, LayoutGrid, ChevronDown,
} from 'lucide-react';
import LiveTicker from './components/LiveTicker';
import IPOAlert from './components/IPOAlert';

// Navigation lives in one place so the desktop bar, the "More" menu and the mobile tab bar stay in sync.
const PRIMARY_NAV = [
  { to: '/', label: 'Exchange', short: 'Exchange', icon: MessageSquare, end: true },
  { to: '/portfolio', label: 'Portfolio', short: 'Portfolio', icon: PieChart },
  { to: '/roadmap', label: 'Futures', short: 'Futures', icon: Map },
  { to: '/changelog', label: 'IPO History', short: 'History', icon: PartyPopper },
  { to: '/hunter', label: 'Talent', short: 'Talent', icon: Briefcase },
  { to: '/profile', label: 'Profile', short: 'Profile', icon: User },
];

const MORE_NAV = [
  { to: '/luxury', label: 'Luxury', icon: Crown, tone: 'bg-amber-100 text-amber-800' },
  { to: '/foundry', label: 'Foundry', icon: Brain, tone: 'bg-purple-100 text-purple-800' },
  { to: '/pricing', label: 'B2B SaaS', icon: Building2, tone: 'bg-blue-100 text-blue-800' },
  { to: '/agency', label: 'AI Agency', icon: Briefcase, tone: 'bg-indigo-100 text-indigo-800' },
  { to: '/pitch', label: 'Shark Pitch', icon: Mic, tone: 'bg-pink-100 text-pink-800' },
  { to: '/ico', label: 'ICO', icon: Rocket, tone: 'bg-emerald-100 text-emerald-800' },
  { to: '/crash', label: 'Crash', icon: Activity, tone: 'bg-red-100 text-red-800' },
  { to: '/empire', label: 'Empire', icon: Globe, tone: 'bg-violet-100 text-violet-800' },
];

// The mobile tab bar keeps four destinations; everything else sits behind "More".
const MOBILE_TABS = PRIMARY_NAV.filter((item) => ['/', '/portfolio', '/roadmap', '/profile'].includes(item.to));
const MOBILE_MORE = [...PRIMARY_NAV.filter((item) => !MOBILE_TABS.includes(item)), ...MORE_NAV];

const MARKET_EVENTS = [
  { type: 'bull', message: '🚀 BULL RUN! Institutional investors are buying in.', color: 'bg-emerald-700' },
  { type: 'bear', message: '🐻 CORRECTION! Prices dip as servers overheat.', color: 'bg-red-700' },
  { type: 'news', message: '📢 NEWS: TechCrunch just mentioned CodeStreet!', color: 'bg-blue-700' },
  { type: 'whale', message: '🐳 WHALE ALERT: Massive pledge detected.', color: 'bg-purple-700' },
  { type: 'ipo', message: '🔔 IPO ALERT: New feature filing expected soon.', color: 'bg-amber-700' },
];

const isActivePath = (pathname, to) => (to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`));

// Closes a popup on Escape or on a pointer press outside of it.
function useDismiss(open, onClose, refs) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    const onPointer = (e) => {
      if (refs.every((ref) => !ref.current || !ref.current.contains(e.target))) onClose();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open, onClose, refs]);
}

const BrandMark = () => (
  <NavLink to="/" end className="flex items-center gap-2.5 shrink-0 rounded-lg" aria-label="CodeStreet home">
    <span className="grid place-items-center w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-sm" aria-hidden="true">
      <Activity className="w-4 h-4" />
    </span>
    <span className="text-lg font-bold tracking-tight text-ink">CodeStreet</span>
  </NavLink>
);

const MarketStatus = ({ className = '' }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand-strong ring-1 ring-emerald-200 ${className}`}>
    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
    Market open
  </span>
);

const desktopLinkClass = ({ isActive }) =>
  `inline-flex items-center gap-2 h-10 px-3 rounded-lg text-sm font-medium transition-colors ${
    isActive ? 'bg-brand-soft text-brand-strong' : 'text-ink-muted hover:text-ink hover:bg-surface-muted'
  }`;

const DesktopMoreMenu = ({ pathname }) => {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef(null);
  const panelRef = useRef(null);
  const refs = useRef([buttonRef, panelRef]).current;
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, refs);
  useEffect(() => { setOpen(false); }, [pathname]);

  const activeInMore = MORE_NAV.some((item) => isActivePath(pathname, item.to));

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="nav-more-menu"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 h-10 px-3 rounded-lg text-sm font-medium transition-colors ${
          activeInMore || open ? 'bg-brand-soft text-brand-strong' : 'text-ink-muted hover:text-ink hover:bg-surface-muted'
        }`}
      >
        <LayoutGrid className="w-4 h-4" aria-hidden="true" />
        More
        <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div
          ref={panelRef}
          id="nav-more-menu"
          className="absolute right-0 mt-2 w-80 rounded-2xl bg-surface p-2 shadow-raised ring-1 ring-line animate-fade-in-down"
        >
          <ul className="grid grid-cols-2 gap-1">
            {MORE_NAV.map(({ to, label, icon: Icon, tone }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl p-2 min-h-11 text-sm font-medium ${
                      isActive ? 'bg-surface-muted text-ink' : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
                    }`
                  }
                >
                  <span className={`grid place-items-center w-8 h-8 rounded-lg ${tone}`} aria-hidden="true">
                    <Icon className="w-4 h-4" />
                  </span>
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

const MobileTabBar = ({ pathname }) => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const sheetRef = useRef(null);
  const refs = useRef([triggerRef, sheetRef]).current;
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, refs);
  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    sheetRef.current?.querySelector('a')?.focus();
    return () => {
      document.body.style.overflow = overflow;
      if (previous && previous.focus) previous.focus();
    };
  }, [open]);

  const activeInMore = MOBILE_MORE.some((item) => isActivePath(pathname, item.to));

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-40 bg-gray-950/40 lg:hidden animate-fade-in" aria-hidden="true" />
      )}
      {open && (
        <div
          ref={sheetRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-more-title"
          className="fixed inset-x-0 bottom-0 z-50 lg:hidden rounded-t-3xl bg-surface px-4 pt-3 pb-24 shadow-raised animate-fade-in-up"
        >
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line-strong" aria-hidden="true" />
          <div className="flex items-center justify-between mb-3">
            <h2 id="mobile-more-title" className="text-base font-semibold text-ink">All sections</h2>
            <button
              type="button"
              onClick={close}
              aria-label="Close menu"
              className="grid place-items-center w-11 h-11 -mr-2 rounded-full text-ink-subtle hover:bg-surface-muted hover:text-ink"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
          <ul className="grid grid-cols-2 gap-2">
            {MOBILE_MORE.map(({ to, label, icon: Icon, tone }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={to === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-2xl p-3 min-h-14 text-sm font-medium ring-1 ${
                      isActive ? 'bg-brand-soft text-brand-strong ring-emerald-200' : 'bg-surface text-ink ring-line'
                    }`
                  }
                >
                  <span className={`grid place-items-center w-9 h-9 rounded-xl ${tone || 'bg-surface-muted text-ink-muted'}`} aria-hidden="true">
                    <Icon className="w-4 h-4" />
                  </span>
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      )}

      <nav aria-label="Main" className="fixed bottom-0 inset-x-0 z-50 lg:hidden bg-surface/95 backdrop-blur border-t border-line pb-safe">
        <ul className="grid grid-cols-5 h-16">
          {MOBILE_TABS.map(({ to, short, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex h-full flex-col items-center justify-center gap-1 text-xs font-medium ${
                    isActive ? 'text-brand-strong' : 'text-ink-subtle hover:text-ink'
                  }`
                }
              >
                <Icon className="w-6 h-6" aria-hidden="true" />
                {short}
              </NavLink>
            </li>
          ))}
          <li>
            <button
              ref={triggerRef}
              type="button"
              aria-expanded={open}
              aria-haspopup="dialog"
              onClick={() => setOpen((v) => !v)}
              className={`flex w-full h-full flex-col items-center justify-center gap-1 text-xs font-medium ${
                activeInMore || open ? 'text-brand-strong' : 'text-ink-subtle hover:text-ink'
              }`}
            >
              <LayoutGrid className="w-6 h-6" aria-hidden="true" />
              More
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
};

// Random market events. Kept in its own component so the toast never re-renders the page.
const MarketEventToast = () => {
  const [event, setEvent] = useState(null);

  useEffect(() => {
    let hideTimer;
    const interval = setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      if (Math.random() > 0.3) {
        setEvent(MARKET_EVENTS[Math.floor(Math.random() * MARKET_EVENTS.length)]);
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => setEvent(null), 6000);
      }
    }, 45000); // Check every 45s
    return () => {
      clearInterval(interval);
      clearTimeout(hideTimer);
    };
  }, []);

  return (
    <div role="status" aria-live="polite" className="fixed top-28 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
      {event && (
        <div className={`${event.color} text-white px-5 py-3 rounded-2xl shadow-raised flex items-center gap-3 max-w-xl animate-fade-in-down font-semibold text-sm sm:text-base`}>
          <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{event.message}</span>
        </div>
      )}
    </div>
  );
};

const InstallBanner = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setVisible(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-20 inset-x-4 z-50 lg:bottom-6 lg:left-auto lg:right-6 lg:w-96 animate-fade-in-up">
      <div className="flex items-center gap-3 rounded-2xl bg-night p-4 text-white shadow-raised ring-1 ring-emerald-500/30">
        <span className="grid place-items-center w-10 h-10 shrink-0 rounded-full bg-emerald-500/15 text-emerald-300" aria-hidden="true">
          <Download className="w-5 h-5" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm">Install Android App</p>
          <p className="text-emerald-200/90 text-xs">Add to home screen for quick access</p>
        </div>
        <button
          type="button"
          onClick={handleInstallClick}
          className="h-11 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-night text-sm font-semibold transition-colors"
        >
          Install
        </button>
        <button
          type="button"
          onClick={() => setVisible(false)}
          aria-label="Dismiss install banner"
          className="grid place-items-center w-11 h-11 -mr-2 rounded-full text-emerald-200 hover:text-white hover:bg-white/10"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

const Layout = () => {
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:shadow-raised"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40">
        <LiveTicker />
        <div className="bg-surface/90 backdrop-blur border-b border-line">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 lg:h-16 flex items-center gap-4">
            <BrandMark />
            <MarketStatus className="lg:hidden xl:inline-flex ml-auto lg:ml-0" />
            <nav aria-label="Main" className="hidden lg:flex items-center gap-1 ml-auto">
              {PRIMARY_NAV.map(({ to, label, icon: Icon, end }) => (
                <NavLink key={to} to={to} end={end} className={desktopLinkClass}>
                  <Icon className="w-4 h-4 hidden xl:block" aria-hidden="true" />
                  {label}
                </NavLink>
              ))}
              <DesktopMoreMenu pathname={pathname} />
            </nav>
          </div>
        </div>
      </header>

      <IPOAlert />
      <MarketEventToast />

      <main id="main" className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-28 lg:pb-12">
        <Outlet />
      </main>

      <InstallBanner />
      <MobileTabBar pathname={pathname} />

      <footer className="hidden lg:block border-t border-line bg-surface">
        <div className="max-w-7xl mx-auto py-6 px-8 flex items-center justify-between text-sm text-ink-subtle">
          <span className="font-semibold text-ink-muted">CodeStreet</span>
          <p>&copy; {new Date().getFullYear()} CodeStreet. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
