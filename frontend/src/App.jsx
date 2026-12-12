import { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { AudioProvider } from "./context/AudioContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import SearchModal from "./components/SearchModal";
import SiteThemeMusic from "./components/SiteThemeMusic";
import RoyalKingdomIntro from "./components/studio/RoyalKingdomIntro";
import HomePage from "./pages/HomePage";
import LibraryPage from "./pages/LibraryPage";
import NovelDetailPage from "./pages/NovelDetailPage";
import ReaderPage from "./pages/ReaderPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import BookmarksPage from "./pages/BookmarksPage";
import AdminDashboard from "./pages/AdminDashboard";
import StudioPage from "./pages/StudioPage";
import MapPage from "./pages/MapPage";

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#100F0D] pt-36 text-center font-literary italic text-xl text-[#80663C]">
        Verifying Royal Seal...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function AppShell() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const { user, loading } = useAuth();
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");
  const isMap = location.pathname.startsWith("/map");

  return (
    <div className="min-h-screen flex flex-col bg-[#100F0D]">
      <SiteThemeMusic />

      <AnimatePresence>
        {showIntro && <RoyalKingdomIntro onComplete={() => setShowIntro(false)} />}
      </AnimatePresence>

      {!showIntro && (
        <>
          <Navbar onOpenSearch={() => setSearchOpen(true)} />
          <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />

          <div className="flex-1">
            {loading ? (
              <div className="min-h-screen bg-[#100F0D] pt-36 text-center font-literary italic text-xl text-[#80663C]">
                Entering the Kingdom...
              </div>
            ) : (
              <Routes>
                <Route
                  path="/"
                  element={
                    user ? <Navigate to="/studio" replace /> : <Navigate to="/login" replace />
                  }
                />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route
                  path="/studio"
                  element={
                    <RequireAuth>
                      <StudioPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/map"
                  element={
                    <RequireAuth>
                      <MapPage />
                    </RequireAuth>
                  }
                />
                <Route path="/home" element={<RequireAuth><HomePage /></RequireAuth>} />
                <Route path="/library" element={<RequireAuth><LibraryPage /></RequireAuth>} />
                <Route path="/novel/:id" element={<RequireAuth><NovelDetailPage /></RequireAuth>} />
                <Route path="/read/:episodeId" element={<RequireAuth><ReaderPage /></RequireAuth>} />
                <Route path="/bookmarks" element={<RequireAuth><BookmarksPage /></RequireAuth>} />
                <Route path="/admin" element={<RequireAuth><AdminDashboard /></RequireAuth>} />
              </Routes>
            )}
          </div>

          {!isAdmin && !isMap && <Footer />}
        </>
      )}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AudioProvider>
          <AppShell />
        </AudioProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
