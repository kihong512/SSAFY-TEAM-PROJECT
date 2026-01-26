
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "../context/UserContext";
import logoImage from "../assets/images/logo.png";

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
    navigate("/dashboard");
  };

  const handleEmailLogin = async () => {
    if (!email || !password) return;
    setIsLoggingIn(true);
    const success = await loginWithEmail(email, password);
    setIsLoggingIn(false);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden">
      {/* Background Image - Full Screen */}
      <div className="fixed inset-0 z-0">
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#B8E6F0] via-[#E8C4E8] to-[#FFF4C4]"
          style={{
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat'
          }}
        />

        {/* Clean White Grid Overlay */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: `
              linear-gradient(rgba(255, 255, 255, 0.15) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255, 255, 255, 0.15) 1px, transparent 1px)
            `,
            backgroundSize: '50px 50px'
          }}
        />
      </div>

      {/* Logo Breathing Animation */}
      <style>{`
        @keyframes logoBreathing {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.05);
          }
        }
      `}</style>

      {/* Main Content */}
      <div className="relative z-10 flex flex-col items-center justify-center gap-16 px-4">
        {/* Logo Image */}
        <div className="relative flex items-center justify-center">
          {/* Soft Glow Behind Logo */}
          <div className="absolute inset-0 blur-3xl bg-gradient-to-r from-pink-400/40 via-purple-400/40 to-pink-400/40 scale-110 animate-pulse"></div>

          {/* Logo */}
          <img
            src={logoImage}
            alt="라고 할때 살걸"
            className="relative max-w-md w-full h-auto drop-shadow-[0_0_30px_rgba(236,72,153,0.5)]"
            style={{
              filter: 'drop-shadow(0 0 20px rgba(168, 85, 247, 0.4))',
              animation: 'logoBreathing 2.5s ease-in-out infinite'
            }}
          />
        </div>

        {/* Button Container */}
        <div className="flex flex-col items-center gap-4 w-full max-w-sm transition-all duration-300">
          {/* Guest Login Button with Neon Glow - 80% Size */}
          <button
            onClick={handleGuestLogin}
            className={`relative group transition-all duration-500 ${showLogin ? 'scale-90 opacity-80' : 'scale-100'}`}
          >
            {/* Button Glow Effect */}
            <div className="absolute -inset-1 bg-gradient-to-r from-pink-500 via-purple-500 to-pink-500 rounded-2xl blur-lg opacity-75 group-hover:opacity-100 transition-opacity duration-300 group-hover:blur-xl"></div>

            {/* Main Button */}
            <div
              className="relative px-10 py-4 bg-gradient-to-br from-[#EC4899] to-[#A855F7] rounded-2xl border-4 border-white/30 shadow-[0_0_25px_rgba(236,72,153,0.5),inset_0_2px_0_rgba(255,255,255,0.5),inset_0_-2px_8px_rgba(0,0,0,0.3)] transform transition-all duration-200 group-hover:scale-105 group-hover:shadow-[0_0_40px_rgba(236,72,153,0.8),inset_0_2px_0_rgba(255,255,255,0.5),inset_0_-2px_8px_rgba(0,0,0,0.3)] active:scale-95"
            >
              <span
                className="font-pixel text-2xl sm:text-3xl text-white tracking-wider select-none"
                style={{
                  textShadow: `
                    2px 2px 0px rgba(0,0,0,0.3),
                    0 0 10px rgba(255,255,255,0.5)
                  `
                }}
              >
                ▶ GUEST LOGIN
              </span>
            </div>
          </button>

          {/* Toggle Login Form Button */}
          {!showLogin && (
            <button
              onClick={() => setShowLogin(true)}
              className="mt-2 text-purple-700 font-pixel text-lg hover:text-purple-900 data-[active=true]:opacity-0 transition-opacity hover:underline underline-offset-4"
            >
              이미 계정이 있으신가요?
            </button>
          )}

          {/* Inline Login Form */}
          <div className={`
            w-full overflow-hidden transition-all duration-500 ease-in-out
            ${showLogin ? 'max-h-[300px] opacity-100 mt-4' : 'max-h-0 opacity-0 mt-0'}
          `}>
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl border-2 border-purple-300 shadow-xl flex flex-col gap-3">
              <input
                type="email"
                placeholder="EMAIL"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="font-pixel text-lg p-2 border-2 border-purple-200 rounded focus:outline-none focus:border-purple-500 bg-white/50"
              />
              <input
                type="password"
                placeholder="PASSWORD"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="font-pixel text-lg p-2 border-2 border-purple-200 rounded focus:outline-none focus:border-purple-500 bg-white/50"
              />
              <div className="flex gap-2 mt-2">
                <button
                  onClick={() => setShowLogin(false)}
                  className="flex-1 py-2 font-pixel text-purple-600 border-2 border-purple-300 rounded hover:bg-purple-50"
                >
                  CANCEL
                </button>
                <button
                  onClick={handleEmailLogin}
                  disabled={isLoggingIn}
                  className="flex-[2] py-2 font-pixel text-white bg-purple-600 border-2 border-purple-700 rounded hover:bg-purple-700 shadow-md active:translate-y-px"
                >
                  {isLoggingIn ? "LOADING..." : "LOGIN"}
                </button>
              </div>
            </div>
          </div>

          {/* Caption */}
          {!showLogin && (
            <p
              className="font-rounded text-purple-800/90 text-lg sm:text-xl tracking-wide select-none mt-4 transition-opacity duration-300"
              style={{
                textShadow: `
                  0 0 10px rgba(255,255,255,0.8),
                  1px 1px 2px rgba(0,0,0,0.1)
                `
              }}
            >
              Play first, regret later.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}