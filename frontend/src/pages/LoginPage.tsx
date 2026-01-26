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

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();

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

    return (
        <div className="min-h-screen bg-[#e0e0e0] flex items-center justify-center p-4">
            <div className="absolute top-4 left-4">
                <Button
                    variant="ghost"
                    onClick={() => navigate("/")}
                    className="font-pixel text-gray-600 hover:text-black"
                >
                    <ArrowLeft className="mr-2 h-4 w-4" /> BACK
                </Button>
            </div>

            <RetroCard className="w-full max-w-md p-8 bg-[#f0f0f0]">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-black font-mono tracking-tighter mb-2">LOGIN</h1>
                    <p className="text-gray-500 font-pixel text-xs">WELCOME BACK, TRADER</p>
                </div>

                <form onSubmit={handleLogin} className="space-y-6">
                    <div className="space-y-2">
                        <Label className="font-pixel text-xs text-gray-500">EMAIL (LOGIN ID)</Label>
                        <div className="relative">
                            <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input
                                type="text"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="pl-10 font-pixel bg-white"
                                placeholder="Enter your email"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label className="font-pixel text-xs text-gray-500">PASSWORD</Label>
                        <div className="relative">
                            <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="pl-10 font-pixel bg-white"
                                placeholder="Enter your password"
                            />
                        </div>
                    </div>

                    <Button
                        type="submit"
                        className="w-full h-12 font-pixel text-lg bg-black hover:bg-gray-800 text-white shadow-[4px_4px_0_rgba(0,0,0,0.2)] active:shadow-none active:translate-y-[2px] transition-all"
                        disabled={loading}
                    >
                        {loading ? "LOGGING IN..." : "LOGIN"}
                    </Button>
                </form>

                <div className="mt-6 text-center">
                    <p className="text-xs font-pixel text-gray-500">
                        Don't have an account? <span className="text-blue-600 cursor-pointer hover:underline" onClick={() => navigate("/")}>Play as Guest</span>
                    </p>
                </div>
            </RetroCard>
        </div>
    );
}
