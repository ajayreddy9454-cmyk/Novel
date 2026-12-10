import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Feather } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import OrnamentDivider from "../components/OrnamentDivider";

export default function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      navigate("/studio", { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    window.dispatchEvent(new Event("storyverse-start-music"));
    try {
      await register(username, email, password, displayName || username);
      navigate("/studio", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#100F0D] pt-28 pb-16 px-6 flex items-center justify-center">
      <div className="w-full max-w-md bg-[#1B1916] border border-[#C5A15A]/40 p-8 sm:p-10 candle-glow">
        <div className="text-center mb-6">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full border border-[#C5A15A]/60 flex items-center justify-center">
            <Feather className="w-5 h-5 text-[#C5A15A]" />
          </div>
          <h1 className="font-royal text-2xl tracking-[0.18em] text-[#C5A15A] uppercase">
            Join the Archives
          </h1>
          <p className="font-literary italic text-lg text-[#E9DCC2]/70 mt-1">
            Track your reading & bookmark royal chronicles
          </p>
          <OrnamentDivider compact />
        </div>

        {error && (
          <div className="mb-5 p-3 bg-[#4A171D]/60 border border-[#C5A15A]/40 text-sm text-[#E9DCC2]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-royal text-xs tracking-[0.18em] uppercase text-[#C5A15A] mb-1.5">
              Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-2.5 bg-[#100F0D] border border-[#80663C]/50 focus:border-[#C5A15A] outline-none text-[#E9DCC2]"
            />
          </div>
          <div>
            <label className="block font-royal text-xs tracking-[0.18em] uppercase text-[#C5A15A] mb-1.5">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-4 py-2.5 bg-[#100F0D] border border-[#80663C]/50 focus:border-[#C5A15A] outline-none text-[#E9DCC2]"
            />
          </div>
          <div>
            <label className="block font-royal text-xs tracking-[0.18em] uppercase text-[#C5A15A] mb-1.5">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 bg-[#100F0D] border border-[#80663C]/50 focus:border-[#C5A15A] outline-none text-[#E9DCC2]"
            />
          </div>
          <div>
            <label className="block font-royal text-xs tracking-[0.18em] uppercase text-[#C5A15A] mb-1.5">
              Password (min 6 chars)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 bg-[#100F0D] border border-[#80663C]/50 focus:border-[#C5A15A] outline-none text-[#E9DCC2]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-[#C5A15A] text-[#100F0D] font-royal text-xs tracking-[0.22em] uppercase font-semibold hover:bg-[#d8b772] transition-colors cursor-pointer"
          >
            {loading ? "Inscribing..." : "Create Account"}
          </button>
        </form>

        <p className="mt-6 text-center font-literary text-base text-[#E9DCC2]/70">
          Already inscribed?{" "}
          <Link to="/login" className="text-[#C5A15A] underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
