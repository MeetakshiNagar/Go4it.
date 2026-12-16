import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  BookmarkCheck,
  Compass,
  GitCompare,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  UserCircle,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import BrandMark from './BrandMark.jsx';

const navGroups = [
  {
    label: 'Discover',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/explore', label: 'Explore Opportunities', icon: Compass },
      { to: '/analytics', label: 'Selection Intelligence', icon: BarChart3 },
      { to: '/compare', label: 'Compare Roles', icon: GitCompare },
    ],
  },
  {
    label: 'My Workspace',
    items: [
      { to: '/analysis', label: 'My Career Analysis', icon: Sparkles },
      { to: '/applications', label: 'Saved & Applications', icon: BookmarkCheck },
      { to: '/notifications', label: 'Notifications', icon: Bell, showUnread: true },
      { to: '/profile', label: 'Profile & Settings', icon: UserCircle },
    ],
  },
];

const routeTitles = {
  '/': 'Home',
  '/dashboard': 'Dashboard',
  '/explore': 'Explore Opportunities',
  '/analytics': 'Selection Intelligence & Analytics',
  '/analysis': 'My Career Analysis',
  '/applications': 'Saved & Applications',
  '/compare': 'Opportunity Comparison',
  '/notifications': 'Notifications',
  '/profile': 'Profile & Settings',
  '/admin': 'Admin Portal',
  '/auth': 'Sign In & Account',
};

export default function Layout({ children }) {
  const { user, unreadNotifications, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // Render full-bleed public landing page when unauthenticated at "/"
  if (!user && location.pathname === '/') {
    return children;
  }

  const currentTitle = location.pathname.startsWith('/opportunities/')
    ? 'Opportunity Details'
    : routeTitles[location.pathname] || 'Go4it';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const homeDestination = user ? '/dashboard' : '/';

  const renderNavContent = () => (
    <div className="flex h-full flex-col justify-between py-5 px-4">
      <div className="space-y-6">
        <Link
          to={homeDestination}
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3 px-2 py-1 rounded-lg focus-visible:outline-2 focus-visible:outline-[#35B6A4]"
        >
          <BrandMark size={30} />
          <div>
            <div className="font-display text-lg font-bold tracking-tight text-[#1D2B27] leading-none">
              Go4it
            </div>
            <div className="text-[11px] text-[#53645F] mt-1 leading-none">
              Glimpse. Grasp. Grow.
            </div>
          </div>
        </Link>

        <nav className="space-y-6" aria-label="Main navigation">
          {navGroups.map((group) => (
            <div key={group.label}>
              <div className="px-2 mb-2 text-xs font-medium text-[#53645F]">
                {group.label}
              </div>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                            isActive
                              ? 'bg-[#E8F7F3] text-[#1B7A6D]'
                              : 'text-[#53645F] hover:bg-[#F1F8F6] hover:text-[#1D2B27]'
                          }`
                        }
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.showUnread && unreadNotifications > 0 && (
                          <span className="text-xs font-mono tabular-nums font-semibold text-[#1B7A6D]">
                            {unreadNotifications}
                          </span>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          {user?.role === 'ADMIN' && (
            <div>
              <div className="px-2 mb-2 text-xs font-medium text-[#53645F]">
                Governance
              </div>
              <NavLink
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#E8F7F3] text-[#1B7A6D]'
                      : 'text-[#53645F] hover:bg-[#F1F8F6] hover:text-[#1D2B27]'
                  }`
                }
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Admin Portal</span>
              </NavLink>
            </div>
          )}
        </nav>
      </div>

      <div className="pt-4 border-t border-[#E1ECE8]">
        {user ? (
          <div className="px-2 space-y-3">
            <div>
              <div className="text-sm font-medium text-[#1D2B27] truncate">{user.name}</div>
              <div className="text-xs text-[#53645F] truncate">{user.email}</div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#53645F] bg-[#F7FAF9] border border-[#D9EAE5] rounded-lg hover:bg-[#E8F7F3] hover:text-[#1D2B27] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <Link
            to="/auth"
            onClick={() => setMobileOpen(false)}
            className="block w-full text-center px-4 py-2.5 text-sm font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg transition-colors"
          >
            Login / Sign Up
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7FAF9] text-[#53645F] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-[#E1ECE8] sticky top-0 h-screen overflow-y-auto">
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1D2B27]/30"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full border-r border-[#E1ECE8] overflow-y-auto z-10">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-4 right-4 p-2 text-[#53645F] hover:text-[#1D2B27] rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
            {renderNavContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E1ECE8] px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#53645F] hover:text-[#1D2B27] rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <Link to={homeDestination} className="text-[#53645F] hover:text-[#1D2B27] hidden sm:inline whitespace-nowrap">
                Go4it
              </Link>
              <span className="text-[#A9E5DA] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-display text-base sm:text-lg font-semibold text-[#1D2B27] truncate">
                {currentTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/explore"
              className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Explore Roles
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-[1240px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
