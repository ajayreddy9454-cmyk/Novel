import { useState } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { AudioProvider } from "./context/AudioContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import SearchModal from "./components/SearchModal";
import SiteThemeMusic from "./components/SiteThemeMusic";
import HomePage from "./pages/HomePage";
import LibraryPage from "./pages/LibraryPage";
import NovelDetailPage from "./pages/NovelDetailPage";
import ReaderPage from "./pages/ReaderPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import BookmarksPage from "./pages/BookmarksPage";
import AdminDashboard from "./pages/AdminDashboard";
import StudioPage from "./pages/StudioPage";

function AppShell() {
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");

  return (
    <div className="min-h-screen flex flex-col bg-[#100F0D]">
      <SiteThemeMusic />
      <Navbar onOpenSearch={() => setSearchOpen(true)} />
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />

      <div className="flex-1">
        <Routes>
          <Route path="/" element={<StudioPage />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/novel/:id" element={<NovelDetailPage />} />
          <Route path="/read/:episodeId" element={<ReaderPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/bookmarks" element={<BookmarksPage />} />
          <Route path="/studio" element={<StudioPage />} />
          <Route path="/admin" element={<AdminDashboard />} />
        </Routes>
      </div>

      {!isAdmin && <Footer />}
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
