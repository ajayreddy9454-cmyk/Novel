import { Crown } from "lucide-react";
import { Link } from "react-router-dom";
import OrnamentDivider from "./OrnamentDivider";

export default function Footer() {
  return (
    <footer className="bg-[#100F0D] border-t border-[#80663C]/30 pt-14 pb-10 px-6">
      <div className="max-w-7xl mx-auto text-center">
        <div className="flex items-center justify-center gap-3 mb-3">
          <Crown className="w-5 h-5 text-[#C5A15A]" />
          <span className="font-royal text-lg tracking-[0.28em] text-[#C5A15A]">STORYVERSE</span>
        </div>
        <p className="font-literary italic text-[#E9DCC2]/65 text-lg max-w-md mx-auto">
          "Empires rise. Kingdoms fall. Legends remain."
        </p>

        <OrnamentDivider compact />

        <div className="flex flex-wrap justify-center gap-8 text-xs font-royal tracking-[0.18em] uppercase text-[#E9DCC2]/60 mb-8">
          <Link to="/" className="hover:text-[#C5A15A] transition-colors">
            Sanctum
          </Link>
          <Link to="/library" className="hover:text-[#C5A15A] transition-colors">
            Novel Library
          </Link>
          <Link to="/bookmarks" className="hover:text-[#C5A15A] transition-colors">
            Archives
          </Link>
          <Link to="/login" className="hover:text-[#C5A15A] transition-colors">
            Royal Court
          </Link>
        </div>

        <p className="text-xs text-[#80663C] tracking-widest uppercase">
          © {new Date().getFullYear()} STORYVERSE — Royal Manuscript & Literary Chronicles
        </p>
      </div>
    </footer>
  );
}
