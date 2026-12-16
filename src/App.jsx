import React, { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './Layout';
import Board from './pages/Board';
import WhaleAlert from './components/WhaleAlert';
import DividendAlert from './components/DividendAlert';
import PageFallback from './components/PageFallback';

// The exchange board is the landing page and ships in the main bundle. Every other screen is
// loaded on demand, so heavy libraries (charts, zip export, Stripe) only download when used.
const Roadmap = lazy(() => import('./pages/Roadmap'));
const Changelog = lazy(() => import('./pages/Changelog'));
const FeatureDetail = lazy(() => import('./pages/FeatureDetail'));
const HunterProfile = lazy(() => import('./pages/HunterProfile'));
const AdminWealth = lazy(() => import('./pages/AdminWealth'));
const Portfolio = lazy(() => import('./pages/Portfolio'));
const UserProfile = lazy(() => import('./components/UserProfile'));
const Foundry = lazy(() => import('./pages/Foundry'));
const Pricing = lazy(() => import('./pages/Pricing'));
const LuxuryStore = lazy(() => import('./pages/LuxuryStore'));
const Agency = lazy(() => import('./pages/Agency'));
const VCPitch = lazy(() => import('./pages/VCPitch'));
const ICO = lazy(() => import('./pages/ICO'));
const CrashGame = lazy(() => import('./pages/CrashGame'));
const Empire = lazy(() => import('./pages/Empire'));

const page = (Component) => (
  <Suspense fallback={<PageFallback />}>
    <Component />
  </Suspense>
);

function App() {
  return (
    <>
    <WhaleAlert />
    <DividendAlert />
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Board />} />
        <Route path="portfolio" element={page(Portfolio)} />
        <Route path="roadmap" element={page(Roadmap)} />
        <Route path="changelog" element={page(Changelog)} />
        <Route path="feature/:id" element={page(FeatureDetail)} />
        <Route path="hunter" element={page(HunterProfile)} />
        <Route path="admin/wealth" element={page(AdminWealth)} />
        <Route path="profile" element={page(UserProfile)} />
        <Route path="foundry" element={page(Foundry)} />
        <Route path="pricing" element={page(Pricing)} />
        <Route path="luxury" element={page(LuxuryStore)} />
        <Route path="agency" element={page(Agency)} />
        <Route path="pitch" element={page(VCPitch)} />
        <Route path="ico" element={page(ICO)} />
        <Route path="crash" element={page(CrashGame)} />
        <Route path="empire" element={page(Empire)} />
      </Route>
    </Routes>
    </>
  );
}

export default App;
