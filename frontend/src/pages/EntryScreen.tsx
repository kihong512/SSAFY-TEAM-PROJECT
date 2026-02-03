
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "../context/UserContext";
import logoImage from "../assets/logo.png";

interface EntryScreenProps {
  onLogin: (nickname: string) => void;
}

export function EntryScreen({ onLogin }: EntryScreenProps) {
  const navigate = useNavigate();
  const { loginWithEmail } = useUser();

  const [showLogin, setShowLogin] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleGuestLogin = () => {
    onLogin("게스트");
    navigate("/");
  };

  const handleEmailLogin = async () => {
    if (!email || !password) return;
    setIsLoggingIn(true);
    await loginWithEmail(email, password);
    setIsLoggingIn(false);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden bg-slate-50">
      {/* Background - Cool Minimal */}
      <div className="fixed inset-0 z-0">
        <div
          className="absolute inset-0 bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-100"
          style={{
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat'
          }}
        />

        {/* Clean Grid Overlay */}
        <div
          className="absolute inset-0 pointer-events-none opacity-40"
          style={{
            backgroundImage: `
              linear-gradient(rgba(59, 130, 246, 0.05) 1px, transparent 1px),
              linear-gradient(90deg, rgba(59, 130, 246, 0.05) 1px, transparent 1px)
            `,
            backgroundSize: '40px 40px'
          }}
        />

        {/* Ambient Glows */}
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-400/10 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-indigo-400/10 rounded-full blur-[100px]" />
      </div>

      {/* Logo Breathing Animation */}
      <style>{`
        @keyframes logoBreathing {
          0%, 100% {
            transform: scale(1);
            filter: drop-shadow(0 0 15px rgba(59, 130, 246, 0.3));
          }
          50% {
            transform: scale(1.03);
            filter: drop-shadow(0 0 25px rgba(59, 130, 246, 0.5));
          }
        }
      `}</style>

      {/* Main Content */}
      <div className="relative z-10 flex flex-col items-center justify-center gap-12 px-4">
        {/* Logo Image */}
        <div className="relative flex items-center justify-center">
          {/* Cool Glow Behind Logo */}
          <div className="absolute inset-0 blur-3xl bg-gradient-to-r from-blue-400/20 via-indigo-400/20 to-cyan-400/20 scale-125 animate-pulse"></div>

          {/* Logo */}
          <img
            src={logoImage}
            alt="라고 할때 살걸"
            className="relative max-w-md w-full h-auto"
            style={{
              animation: 'logoBreathing 3s ease-in-out infinite'
            }}
          />
        </div>

        {/* Button Container */}
        <div className="flex flex-col items-center gap-6 w-full max-w-sm transition-all duration-300">
          {/* Guest Login Button with Cool Glow */}
          <button
            onClick={handleGuestLogin}
            className={`relative group transition-all duration-500 ${showLogin ? 'scale-90 opacity-80' : 'scale-100'}`}
          >
            {/* Button Glow Effect */}
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 rounded-xl blur opacity-30 group-hover:opacity-60 transition-opacity duration-300 group-hover:blur-md"></div>

            {/* Main Button */}
            <div
              className="relative px-12 py-4 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl border border-blue-400/30 shadow-[0_4px_20px_rgba(37,99,235,0.3),inset_0_1px_0_rgba(255,255,255,0.2)] transform transition-all duration-200 group-hover:scale-[1.02] group-hover:shadow-[0_8px_25px_rgba(37,99,235,0.4),inset_0_1px_0_rgba(255,255,255,0.3)] active:scale-[0.98]"
            >
              <span
                className="font-pixel text-xl sm:text-2xl text-white tracking-widest select-none flex items-center gap-3"
                style={{ textShadow: '0 2px 4px rgba(0,0,0,0.2)' }}
              >
                <span>🚀</span> GUEST LOGIN
              </span>
            </div>
          </button>

          {/* Toggle Login Form Button */}
          {!showLogin && (
            <button
              onClick={() => setShowLogin(true)}
              className="mt-2 text-slate-400 font-pixel text-sm hover:text-blue-500 transition-colors hover:underline underline-offset-4"
            >
              이미 계정이 있으신가요?
            </button>
          )}

          {/* Inline Login Form */}
          <div className={`
            w-full overflow-hidden transition-all duration-500 ease-in-out
            ${showLogin ? 'max-h-[300px] opacity-100 mt-4' : 'max-h-0 opacity-0 mt-0'}
          `}>
            <div className="bg-white/90 backdrop-blur-md p-6 rounded-2xl border border-slate-200 shadow-xl">
              <form onSubmit={(e) => {
                e.preventDefault();
                handleEmailLogin();
              }} className="flex flex-col gap-3">
                <input
                  type="email"
                  placeholder="EMAIL"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="font-pixel text-sm p-3 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-slate-50 transition-all text-slate-700 placeholder:text-slate-400"
                />
                <input
                  type="password"
                  placeholder="PASSWORD"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="font-pixel text-sm p-3 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-slate-50 transition-all text-slate-700 placeholder:text-slate-400"
                />
                <div className="flex gap-2 mt-2">
                  <button
                    type="submit"
                    disabled={isLoggingIn}
                    className="flex-[2] py-2.5 font-pixel text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all active:translate-y-px disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isLoggingIn ? "LOADING..." : "LOGIN"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLogin(false)}
                    className="flex-1 py-2.5 font-pixel text-sm text-slate-500 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    CANCEL
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Caption */}
          {!showLogin && (
            <p
              className="font-mono text-slate-400 text-xs tracking-widest uppercase select-none mt-8 transition-opacity duration-300"
            >
              Play first, regret later.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
