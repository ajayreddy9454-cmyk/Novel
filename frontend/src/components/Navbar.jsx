import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Crown, Search, Bookmark, Shield, LogOut, Menu, X, Compass } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../context/AuthContext";

export default function Navbar({ onOpenSearch }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAdmin, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const navBg =
    scrolled || !isHome
      ? "bg-[#100F0D]/95 backdrop-blur-md border-b border-[#C5A15A]/20 shadow-[0_8px_30px_rgba(0,0,0,0.6)]"
      : "bg-gradient-to-b from-[#100F0D]/80 to-transparent border-b border-transparent";

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${navBg}`}>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between">
        {/* Royal Gold Logo */}
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-full border border-[#C5A15A]/50 bg-[#1B1916]/80 flex items-center justify-center group-hover:border-[#C5A15A] group-hover:shadow-[0_0_20px_rgba(197,161,90,0.3)] transition-all duration-300">
            <Crown className="w-5 h-5 text-[#C5A15A]" />
          </div>
          <div className="flex flex-col">
            <span className="font-royal text-lg sm:text-xl tracking-[0.22em] text-[#C5A15A] font-semibold">
              STORYVERSE
            </span>
            <span className="text-[10px] tracking-[0.3em] uppercase text-[#80663C] hidden sm:block">
              Royal Chronicles
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden md:flex items-center gap-8 text-xs tracking-[0.18em] uppercase font-royal">
          <Link
            to="/studio"
            className="text-[#C5A15A] hover:text-[#E9DCC2] transition-colors relative py-1"
          >
            Writing Studio
          </Link>
          <Link
            to="/map"
            className="text-[#E9DCC2]/90 hover:text-[#C5A15A] transition-colors flex items-center gap-1.5 py-1"
          >
            <Compass className="w-3.5 h-3.5 text-[#C5A15A]" />
            MAP
          </Link>
          {user && (
            <Link
              to="/bookmarks"
              className="text-[#E9DCC2]/85 hover:text-[#C5A15A] transition-colors flex items-center gap-1.5 py-1"
            >
              <Bookmark className="w-3.5 h-3.5 text-[#C5A15A]" />
              Archives
            </Link>
          )}
          {isAdmin && (
            <Link
              to="/admin"
              className="text-[#C5A15A] hover:text-[#E9DCC2] transition-colors flex items-center gap-1.5 py-1 border border-[#C5A15A]/40 px-3 rounded bg-[#4A171D]/30"
            >
              <Shield className="w-3.5 h-3.5" />
              Royal Studio
            </Link>
          )}
        </nav>

        {/* Right Actions */}
        <div className="hidden md:flex items-center gap-4">
          <button
            onClick={onOpenSearch}
            className="p-2.5 rounded-full border border-[#80663C]/40 text-[#E9DCC2]/80 hover:text-[#C5A15A] hover:border-[#C5A15A]/70 transition-all cursor-pointer"
            title="Search Chronicles"
          >
            <Search className="w-4 h-4" />
          </button>

          {user ? (
            <div className="flex items-center gap-3">
              <span className="text-xs font-literary italic text-[#E9DCC2]/75 text-base">
                {user.display_name}
              </span>
              <button
                onClick={() => {
                  logout();
                  navigate("/");
                }}
                className="p-2 rounded border border-[#80663C]/40 text-[#E9DCC2]/70 hover:text-[#C5A15A] hover:border-[#C5A15A]/60 transition-colors cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="font-royal text-xs tracking-[0.18em] uppercase px-5 py-2.5 border border-[#C5A15A]/60 text-[#C5A15A] hover:bg-[#C5A15A] hover:text-[#100F0D] transition-all duration-300"
            >
              Enter Court
            </Link>
          )}
        </div>

        {/* Mobile Menu Button */}
        <div className="flex md:hidden items-center gap-2">
          <button
            onClick={onOpenSearch}
            className="p-2 text-[#E9DCC2] hover:text-[#C5A15A]"
            aria-label="Search"
          >
            <Search className="w-5 h-5" />
          </button>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 text-[#C5A15A]"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-[#100F0D]/98 border-b border-[#C5A15A]/25 px-6 py-5 space-y-4 font-royal text-xs tracking-[0.2em] uppercase"
          >
            <Link to="/studio" className="block py-2 text-[#C5A15A]">
              Writing Studio
            </Link>
            <Link to="/map" className="block py-2 text-[#E9DCC2] hover:text-[#C5A15A]">
              MAP
            </Link>
            {user && (
              <Link to="/bookmarks" className="block py-2 text-[#E9DCC2] hover:text-[#C5A15A]">
                Saved Archives
              </Link>
            )}
            {isAdmin && (
              <Link to="/admin" className="block py-2 text-[#C5A15A]">
                Royal Studio (Admin)
              </Link>
            )}
            {user ? (
              <button
                onClick={() => {
                  logout();
                  navigate("/");
                }}
                className="block py-2 text-[#E9DCC2]/70 hover:text-[#C5A15A]"
              >
                Sign Out ({user.display_name})
              </button>
            ) : (
              <Link to="/login" className="block py-2 text-[#C5A15A]">
                Enter Court / Sign In
              </Link>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
