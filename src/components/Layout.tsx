import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBars,
  faBookOpen,
  faCompass,
  faFileContract,
  faGear,
  faRightFromBracket,
  faUser,
  faXmark
} from '@fortawesome/free-solid-svg-icons';
import { apiFetch } from '../lib/api';
import type { User } from '../types/api';

interface LayoutProps {
  user: User;
  onLoggedOut: () => void;
}

export function Layout({ user, onLoggedOut }: LayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  async function handleLogout() {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    onLoggedOut();
    navigate('/login');
  }

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-emerald-50 text-emerald-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5 text-slate-900 font-bold text-lg">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
                <FontAwesomeIcon icon={faCompass} />
              </span>
              <span>dicarikan</span>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              <NavLink to="/" end className={navLinkClass}>
                <FontAwesomeIcon icon={faCompass} />
                <span>Pencarian</span>
              </NavLink>
              <NavLink to="/settings/templates" className={navLinkClass}>
                <FontAwesomeIcon icon={faGear} />
                <span>Template WhatsApp</span>
              </NavLink>
              <NavLink to="/terms" className={navLinkClass}>
                <FontAwesomeIcon icon={faFileContract} />
                <span>Syarat & Etika</span>
              </NavLink>
              <a
                href="/api/docs"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <FontAwesomeIcon icon={faBookOpen} />
                <span>Dokumentasi API</span>
              </a>
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">
              <FontAwesomeIcon icon={faUser} className="text-slate-500" />
              <span>{user.name}</span>
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <FontAwesomeIcon icon={faRightFromBracket} />
              <span>Keluar</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700"
            aria-label="Buka menu navigasi"
          >
            <FontAwesomeIcon icon={menuOpen ? faXmark : faBars} />
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
            <NavLink to="/" end className={navLinkClass} onClick={() => setMenuOpen(false)}>
              <FontAwesomeIcon icon={faCompass} />
              <span>Pencarian</span>
            </NavLink>
            <NavLink
              to="/settings/templates"
              className={navLinkClass}
              onClick={() => setMenuOpen(false)}
            >
              <FontAwesomeIcon icon={faGear} />
              <span>Template WhatsApp</span>
            </NavLink>
            <NavLink to="/terms" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              <FontAwesomeIcon icon={faFileContract} />
              <span>Syarat & Etika</span>
            </NavLink>
            <a
              href="/api/docs"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              <FontAwesomeIcon icon={faBookOpen} />
              <span>Dokumentasi API</span>
            </a>
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-600">{user.email}</span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700"
              >
                <FontAwesomeIcon icon={faRightFromBracket} />
                <span>Keluar</span>
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
