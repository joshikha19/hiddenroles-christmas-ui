import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#0B0D0C] text-white">
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-6">
        <div className="flex flex-col justify-between gap-10 md:flex-row md:items-start">
          <div className="max-w-xs">
            <Link to="/" className="inline-flex items-center gap-2 text-lg font-bold tracking-tight">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-xs font-bold text-[#0B0D0C]">
                H
              </span>
              <span>HiddenRoles</span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              Direct-from-employer job openings synced straight from official career pages — no
              recruiters, no reposts, no ghost jobs.
            </p>
            <Link
              to="/start"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#0B0D0C] transition-opacity hover:opacity-90"
            >
              <span>Get started</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-10 text-sm sm:grid-cols-3">
            <div>
              <div className="font-semibold text-white">Product</div>
              <ul className="mt-3 space-y-2.5 text-zinc-400">
                <li>
                  <Link to="/jobs" className="transition-colors hover:text-white">
                    Live Job Board
                  </Link>
                </li>
                <li>
                  <Link to="/start" className="transition-colors hover:text-white">
                    5-Step Match Quiz
                  </Link>
                </li>
                <li>
                  <Link to="/elite" className="transition-colors hover:text-white">
                    HiddenRoles Elite
                  </Link>
                </li>
                <li>
                  <Link to="/unlock" className="transition-colors hover:text-white">
                    Pricing
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <div className="font-semibold text-white">Westrel</div>
              <ul className="mt-3 space-y-2.5 text-zinc-400">
                <li>
                  <a
                    href="https://westrel.tech"
                    target="_blank"
                    rel="noreferrer noopener"
                    className="transition-colors hover:text-white"
                  >
                    Westrel Home
                  </a>
                </li>
                <li>
                  <a
                    href="https://westrel.tech/carryon"
                    target="_blank"
                    rel="noreferrer noopener"
                    className="transition-colors hover:text-white"
                  >
                    CarryOn Extension
                  </a>
                </li>
                <li>
                  <a
                    href="mailto:support@westrel.tech"
                    className="transition-colors hover:text-white"
                  >
                    support@westrel.tech
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <div className="font-semibold text-white">Legal</div>
              <ul className="mt-3 space-y-2.5 text-zinc-400">
                <li>
                  <a
                    href="https://westrel.tech/privacy"
                    target="_blank"
                    rel="noreferrer noopener"
                    className="transition-colors hover:text-white"
                  >
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a
                    href="https://westrel.tech/terms"
                    target="_blank"
                    rel="noreferrer noopener"
                    className="transition-colors hover:text-white"
                  >
                    Terms of Service
                  </a>
                </li>
                <li>
                  <a
                    href="https://westrel.tech/refunds"
                    target="_blank"
                    rel="noreferrer noopener"
                    className="transition-colors hover:text-white"
                  >
                    Refund Policy
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center">
          <span>© 2026 Westrel · Operated by Yashwanth Rajesh Kumar</span>
          <span className="font-mono text-[11px]">
            Direct employer openings · Updated every 2 hours
          </span>
        </div>
      </div>
    </footer>
  );
}
