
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
    await loginWithEmail(email, password);
    setIsLoggingIn(false);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden">
      {/* Background - Warm Pastel */}
      <div className="fixed inset-0 z-0">
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#FFF0EB] via-[#FFF8F3] to-[#F7E7DC]"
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
              linear-gradient(rgba(255, 255, 255, 0.3) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255, 255, 255, 0.3) 1px, transparent 1px)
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
          <div className="absolute inset-0 blur-3xl bg-gradient-to-r from-[#FFB4A2]/30 via-[#E5989B]/30 to-[#C9B6E4]/30 scale-110 animate-pulse"></div>

          {/* Logo */}
          <img
            src={logoImage}
            alt="라고 할때 살걸"
            className="relative max-w-md w-full h-auto drop-shadow-[0_0_30px_rgba(229,152,155,0.5)]"
            style={{
              filter: 'drop-shadow(0 0 20px rgba(255,180,162,0.4))',
              animation: 'logoBreathing 2.5s ease-in-out infinite'
            }}
          />
        </div>

        {/* Button Container */}
        <div className="flex flex-col items-center gap-4 w-full max-w-sm transition-all duration-300">
          {/* Guest Login Button with Warm Glow */}
          <button
            onClick={handleGuestLogin}
            className={`relative group transition-all duration-500 ${showLogin ? 'scale-90 opacity-80' : 'scale-100'}`}
          >
            {/* Button Glow Effect */}
            <div className="absolute -inset-1 bg-gradient-to-r from-[#FFB4A2] via-[#E5989B] to-[#FFB4A2] rounded-2xl blur-lg opacity-75 group-hover:opacity-100 transition-opacity duration-300 group-hover:blur-xl"></div>

            {/* Main Button */}
            <div
              className="relative px-10 py-4 bg-gradient-to-br from-[#FFB4A2] to-[#E5989B] rounded-2xl border-4 border-white/30 shadow-[0_0_25px_rgba(255,180,162,0.5),inset_0_2px_0_rgba(255,255,255,0.5),inset_0_-2px_8px_rgba(0,0,0,0.2)] transform transition-all duration-200 group-hover:scale-105 group-hover:shadow-[0_0_40px_rgba(229,152,155,0.8),inset_0_2px_0_rgba(255,255,255,0.5),inset_0_-2px_8px_rgba(0,0,0,0.2)] active:scale-95"
            >
              <span
                className="font-pixel text-2xl sm:text-3xl text-white tracking-wider select-none"
                style={{
                  textShadow: `
                    2px 2px 0px rgba(0,0,0,0.2),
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
              className="mt-2 text-[#B5838D] font-pixel text-lg hover:text-[#E5989B] data-[active=true]:opacity-0 transition-opacity hover:underline underline-offset-4"
            >
              이미 계정이 있으신가요?
            </button>
          )}

          {/* Inline Login Form */}
          <div className={`
            w-full overflow-hidden transition-all duration-500 ease-in-out
            ${showLogin ? 'max-h-[300px] opacity-100 mt-4' : 'max-h-0 opacity-0 mt-0'}
          `}>
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl border-2 border-[#E5989B] shadow-xl flex flex-col gap-3">
              <input
                type="email"
                placeholder="EMAIL"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="font-pixel text-lg p-2 border-2 border-[#E5989B]/30 rounded focus:outline-none focus:border-[#E5989B] bg-white/50"
              />
              <input
                type="password"
                placeholder="PASSWORD"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="font-pixel text-lg p-2 border-2 border-[#E5989B]/30 rounded focus:outline-none focus:border-[#E5989B] bg-white/50"
              />
              <div className="flex gap-2 mt-2">
                <button
                  onClick={() => setShowLogin(false)}
                  className="flex-1 py-2 font-pixel text-[#B5838D] border-2 border-[#E5989B] rounded hover:bg-[#FFF0EB]"
                >
                  CANCEL
                </button>
                <button
                  onClick={handleEmailLogin}
                  disabled={isLoggingIn}
                  className="flex-[2] py-2 font-pixel text-white bg-[#E5989B] border-2 border-[#E5989B] rounded hover:bg-[#FFB4A2] shadow-md active:translate-y-px"
                >
                  {isLoggingIn ? "LOADING..." : "LOGIN"}
                </button>
              </div>
            </div>
          </div>

          {/* Caption */}
          {!showLogin && (
            <p
              className="font-rounded text-[#B5838D] text-lg sm:text-xl tracking-wide select-none mt-4 transition-opacity duration-300"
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
