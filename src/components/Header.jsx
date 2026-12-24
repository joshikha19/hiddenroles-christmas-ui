import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, CreditCard, LayoutList, LogOut, Moon, Snowflake, Sparkles, Sun } from 'lucide-react';
import { AUTH_CHANGE_EVENT, getStoredSession, signOut } from '../lib/auth.js';
import { useTheme } from '../context/ThemeContext.jsx';

export default function Header({ snowing = true, onToggleSnow }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const isElite = location.pathname.startsWith('/elite');
  const isCreamEligible =
    location.pathname === '/' ||
    location.pathname === '/jobs' ||
    location.pathname === '/unlock';
  const isWinterLanding = location.pathname === '/';
  const isCreamLanding = isCreamEligible && !isDark && !isElite;
  const [session, setSession] = useState(() => getStoredSession());
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const onAuth = (e) => setSession(e?.detail ?? getStoredSession());
    window.addEventListener(AUTH_CHANGE_EVENT, onAuth);
    window.addEventListener('storage', onAuth);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, onAuth);
      window.removeEventListener('storage', onAuth);
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [menuOpen]);

  const isSignedIn = Boolean(session?.access_token && session?.user?.email);
  const userEmail = session?.user?.email || '';
  const userInitial = (session?.user?.full_name || userEmail || 'U').trim().charAt(0).toUpperCase();

  const handleLogout = async () => {
    setMenuOpen(false);
    await signOut();
    navigate('/');
  };

  const shellClass = isCreamLanding
    ? 'border-black/[0.08] bg-white/88 text-cream-ink shadow-[0_8px_30px_rgba(17,19,21,0.06)]'
    : isElite
      ? 'border-[#D4AF37]/25 bg-[#0E0E12]/88 text-ink shadow-[0_8px_30px_rgba(0,0,0,0.4)]'
      : 'border-white/10 bg-[#111114]/88 text-ink shadow-[0_8px_30px_rgba(0,0,0,0.35)]';

  const navPillClass = isCreamLanding
    ? 'bg-cream text-cream-muted'
    : 'bg-white/[0.05] text-muted';

  const navLinkHover = isCreamLanding
    ? 'hover:bg-white hover:text-cream-ink'
    : 'hover:bg-white/[0.08] hover:text-ink';

  return (
    <div className="sticky top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4">
      <header
        className={`mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 rounded-full border px-4 backdrop-blur-md transition-colors sm:px-5 ${shellClass}`}
      >
        <Link
          to={isElite ? '/elite' : '/'}
          className="flex shrink-0 items-center gap-2 whitespace-nowrap pl-1"
        >
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
              isElite
                ? 'bg-[#D4AF37] text-canvas'
                : isCreamLanding
                  ? 'bg-cream-ink text-white'
                  : 'bg-ink text-canvas'
            }`}
          >
            H
          </span>
          <span className="text-[15px] font-bold tracking-tight">HiddenRoles</span>
          {isElite ? (
            <span className="hr-elite-pill">ELITE</span>
          ) : (
            <span
              className={`hidden rounded-full px-2 py-0.5 font-mono text-[10px] sm:inline-block ${
                isCreamLanding
                  ? 'bg-cream text-cream-muted'
                  : 'border border-line bg-surface text-muted'
              }`}
            >
              by Westrel
            </span>
          )}
        </Link>

        {/* Center Pill Nav (desktop) */}
        <nav
          className={`hidden items-center gap-1 rounded-full p-1 text-[13px] font-medium md:flex ${navPillClass}`}
        >
          <Link
            to="/jobs"
            className={`rounded-full px-3.5 py-1 transition-colors ${navLinkHover}`}
          >
            Live Board
          </Link>
          <Link
            to="/start"
            className={`rounded-full px-3.5 py-1 transition-colors ${navLinkHover}`}
          >
            Match Quiz
          </Link>
          <Link
            to="/elite"
            className={`rounded-full px-3.5 py-1 transition-colors ${
              isElite
                ? 'bg-[#D4AF37]/20 text-[#F0D78C]'
                : isCreamLanding
                  ? 'text-amber-800 hover:bg-amberhub/40'
                  : 'text-[#E5C76B] hover:bg-[#D4AF37]/15'
            }`}
          >
            ✦ Elite
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          {isWinterLanding && (
            <button
              type="button"
              onClick={onToggleSnow}
              aria-label={snowing ? 'Pause snowfall' : 'Resume snowfall'}
              aria-pressed={snowing}
              title={snowing ? 'Pause snowfall' : 'Resume snowfall'}
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                isCreamLanding
                  ? 'border-black/[0.08] bg-cream text-cream-ink hover:bg-black/[0.06]'
                  : 'border-white/15 bg-white/[0.06] text-ink hover:bg-white/[0.12]'
              }`}
            >
              <Snowflake className="h-4 w-4" />
            </button>
          )}

          {isCreamEligible && (
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                isCreamLanding
                  ? 'border-black/[0.08] bg-cream text-cream-ink hover:bg-black/[0.06]'
                  : 'border-white/15 bg-white/[0.06] text-ink hover:bg-white/[0.12]'
              }`}
            >
              {isDark ? <Sun className="h-4 w-4 text-[#F8D44C]" /> : <Moon className="h-4 w-4" />}
            </button>
          )}

          {!isElite && (
            <Link
              to="/elite"
              className={`inline-flex items-center rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] md:hidden ${
                isCreamLanding
                  ? 'bg-amberhub/75 text-cream-ink'
                  : 'border border-[#D4AF37]/45 bg-[#D4AF37]/15 text-[#E5C76B]'
              }`}
            >
              ✦ ELITE
            </Link>
          )}

          {isSignedIn ? (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="Open profile menu"
                className={`flex items-center gap-2 rounded-full border py-1 pl-1 pr-2.5 text-[13px] font-medium transition-colors ${
                  isCreamLanding
                    ? 'border-black/[0.08] bg-cream text-cream-ink hover:bg-black/[0.05]'
                    : isElite
                      ? 'border-[#D4AF37]/30 bg-white/[0.06] text-ink hover:bg-white/[0.1]'
                      : 'border-white/15 bg-white/[0.06] text-ink hover:bg-white/[0.1]'
                }`}
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                    isCreamLanding
                      ? 'bg-cream-ink text-white'
                      : isElite
                        ? 'bg-[#D4AF37] text-canvas'
                        : 'bg-ink text-canvas'
                  }`}
                >
                  {userInitial}
                </span>
                <span className="hidden sm:inline">Profile</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    menuOpen ? 'rotate-180' : ''
                  } ${isCreamLanding ? 'text-cream-muted' : 'text-muted'}`}
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className={`absolute right-0 top-full mt-2.5 w-64 overflow-hidden rounded-2xl border p-1.5 backdrop-blur-2xl backdrop-saturate-150 ${
                    isCreamLanding
                      ? 'border-white/80 bg-white/80 text-cream-ink ring-1 ring-black/[0.06] shadow-[0_20px_50px_-12px_rgba(17,19,21,0.2)]'
                      : 'border-white/[0.14] bg-[#16181D]/85 text-ink ring-1 ring-white/[0.05] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.7)]'
                  }`}
                >
                  <div
                    className={`border-b px-3 py-2.5 ${
                      isCreamLanding ? 'border-black/[0.06]' : 'border-white/[0.08]'
                    }`}
                  >
                    <div
                      className={`text-[10.5px] font-semibold uppercase tracking-[0.08em] ${
                        isCreamLanding ? 'text-cream-muted' : 'text-muted'
                      }`}
                    >
                      Westrel Account
                    </div>
                    <div className="mt-0.5 truncate text-xs font-medium">{userEmail}</div>
                  </div>

                  <div className="py-1">
                    <Link
                      to={isElite ? '/elite/jobs' : '/jobs'}
                      role="menuitem"
                      className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] transition-colors ${
                        isCreamLanding ? 'hover:bg-black/[0.05]' : 'hover:bg-white/[0.08]'
                      }`}
                    >
                      <LayoutList className="h-4 w-4 opacity-70" />
                      <span>Live Board</span>
                    </Link>
                    <Link
                      to={isElite ? '/elite/start' : '/start'}
                      role="menuitem"
                      className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] transition-colors ${
                        isCreamLanding ? 'hover:bg-black/[0.05]' : 'hover:bg-white/[0.08]'
                      }`}
                    >
                      <Sparkles className="h-4 w-4 opacity-70" />
                      <span>Match Quiz</span>
                    </Link>
                    <Link
                      to={isElite ? '/elite/unlock' : '/unlock'}
                      role="menuitem"
                      className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] transition-colors ${
                        isCreamLanding ? 'hover:bg-black/[0.05]' : 'hover:bg-white/[0.08]'
                      }`}
                    >
                      <CreditCard className="h-4 w-4 opacity-70" />
                      <span>Plans &amp; Access</span>
                    </Link>
                  </div>

                  <div
                    className={`border-t pt-1 ${
                      isCreamLanding ? 'border-black/[0.06]' : 'border-white/[0.08]'
                    }`}
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-medium transition-colors ${
                        isCreamLanding
                          ? 'text-red-600 hover:bg-red-50'
                          : 'text-red-400 hover:bg-red-500/10'
                      }`}
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Log out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className={`hidden whitespace-nowrap px-2 text-[13px] font-medium transition-colors sm:inline-block ${
                  isCreamLanding ? 'text-cream-muted hover:text-cream-ink' : 'text-muted hover:text-ink'
                }`}
              >
                Log in
              </Link>
              <Link
                to={isElite ? '/elite/start' : '/start'}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-[13px] font-semibold transition-transform duration-150 hover:scale-[1.02] ${
                  isCreamLanding
                    ? 'bg-cream-ink text-white'
                    : isElite
                      ? 'bg-[#E5C76B] text-canvas hover:bg-[#F0D78C]'
                      : 'bg-ink text-canvas'
                }`}
              >
                Get Access
              </Link>
            </>
          )}
        </div>
      </header>
    </div>
  );
}
