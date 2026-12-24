import React, { useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import WinterBackground from './components/WinterBackground.jsx';
import { ThemeProvider, useTheme } from './context/ThemeContext.jsx';
import Landing from './pages/Landing.jsx';
import Quiz from './pages/Quiz.jsx';
import Unlock from './pages/Unlock.jsx';
import Jobs from './pages/Jobs.jsx';
import Login from './pages/Login.jsx';
import EliteLanding from './pages/EliteLanding.jsx';
import EliteQuiz from './pages/EliteQuiz.jsx';
import EliteUnlock from './pages/EliteUnlock.jsx';
import EliteJobs from './pages/EliteJobs.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

function AppShell() {
  const location = useLocation();
  const { isDark } = useTheme();
  const [snowing, setSnowing] = useState(true);
  const isElite = location.pathname.startsWith('/elite');
  const isWinterLanding = location.pathname === '/';
  const isCreamEligible =
    location.pathname === '/' ||
    location.pathname === '/jobs' ||
    location.pathname === '/unlock';
  const useLight = isCreamEligible && !isDark && !isElite;

  return (
    <div
      className={`flex min-h-screen flex-col transition-colors duration-200 ${
        useLight ? 'hr-dot-grid text-cream-ink' : isCreamEligible ? 'hr-dot-grid-dark text-ink' : 'bg-canvas text-ink'
      }`}
    >
      <ScrollToTop />
      {isWinterLanding && <WinterBackground snowing={snowing} isDark={isDark} />}
      <Header snowing={snowing} onToggleSnow={() => setSnowing((active) => !active)} />
      <main className="relative z-10 flex-1">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/start" element={<Quiz />} />
          <Route path="/unlock" element={<Unlock />} />
          <Route path="/jobs" element={<Jobs />} />
          <Route path="/login" element={<Login />} />
          <Route path="/elite" element={<EliteLanding />} />
          <Route path="/elite/start" element={<EliteQuiz />} />
          <Route path="/elite/unlock" element={<EliteUnlock />} />
          <Route path="/elite/jobs" element={<EliteJobs />} />
          <Route path="*" element={<Landing />} />
        </Routes>
      </main>
      <div className="relative z-10">
        <Footer />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppShell />
    </ThemeProvider>
  );
}
