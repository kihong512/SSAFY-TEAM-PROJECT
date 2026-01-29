import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "../context/UserContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { RetroCard } from "../components/ui/RetroCard";
import { ArrowLeft, Key, User as UserIcon } from "lucide-react";
import { toast } from "sonner";

export function LoginPage() {
    const navigate = useNavigate();
    const { loginWithEmail } = useUser();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const performLogin = async () => {
        if (!email || !password) {
            toast.error("이메일과 비밀번호를 입력해주세요");
            return;
        }

        setLoading(true);
        try {
            const success = await loginWithEmail(email, password);
            if (success) {
                navigate("/");
            }
        } finally {
            setLoading(false);
        }
    };

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        performLogin();
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        // IME 입력 중(한글 조합 중)일 때 엔터키 이벤트를 무시하거나
        // 일반적인 엔터 키 입력만 처리하도록 합니다.
        if (e.key === "Enter") {
            // 조합 중이 아닐 때만 실행하거나, 강제로 실행
            if (!e.nativeEvent.isComposing) {
                e.preventDefault(); // 폼 중복 전송 방지
                performLogin();
            }
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-[#FFF0EB] via-[#FFF8F3] to-[#F7E7DC] flex items-center justify-center p-4">
            <div className="absolute top-4 left-4">
                <Button
                    variant="ghost"
                    onClick={() => navigate("/")}
                    className="font-pixel text-[#B5838D] hover:text-[#E5989B]"
                >
                    <ArrowLeft className="mr-2 h-4 w-4" /> BACK
                </Button>
            </div>

            <RetroCard className="w-full max-w-md p-8 bg-white/90 border-2 border-[#E5989B]">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-black font-mono tracking-tighter mb-2 text-[#5D4E6D]">LOGIN</h1>
                    <p className="text-[#B5838D] font-pixel text-xs">WELCOME BACK, TRADER</p>
                </div>

                <form onSubmit={handleFormSubmit} className="space-y-6">
                    <div className="space-y-2">
                        <Label className="font-pixel text-xs text-[#B5838D]">EMAIL (LOGIN ID)</Label>
                        <div className="relative">
                            <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#E5989B]" />
                            <Input
                                type="text"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                onKeyDown={handleKeyDown}
                                className="pl-10 font-pixel bg-white"
                                placeholder="Enter your email"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label className="font-pixel text-xs text-[#B5838D]">PASSWORD</Label>
                        <div className="relative">
                            <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#E5989B]" />
                            <Input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                onKeyDown={handleKeyDown}
                                className="pl-10 font-pixel bg-white"
                                placeholder="Enter your password"
                            />
                        </div>
                    </div>

                    <Button
                        type="submit"
                        className="w-full h-12 font-pixel text-lg bg-gradient-to-r from-[#FFB4A2] to-[#E5989B] hover:from-[#E5989B] hover:to-[#FFB4A2] text-white shadow-[4px_4px_0_rgba(229,152,155,0.3)] active:shadow-none active:translate-y-[2px] transition-all border-0"
                        disabled={loading}
                    >
                        {loading ? "LOGGING IN..." : "LOGIN"}
                    </Button>
                </form>

                <div className="mt-6 text-center">
                    <p className="text-xs font-pixel text-[#B5838D]">
                        Don't have an account? <span className="text-[#E5989B] cursor-pointer hover:underline" onClick={() => navigate("/")}>Play as Guest</span>
                    </p>
                </div>
            </RetroCard>
        </div>
    );
}
