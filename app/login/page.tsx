"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.message || "Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f6f7] flex items-center justify-center p-4 sm:p-8 font-sans">
      {/* Container taking 70-80% width with max width for extra large screens */}
      <div className="w-full max-w-5xl lg:w-[75%] flex flex-col md:flex-row bg-white rounded-[20px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden min-h-[600px]">
        {/* Left Section (Login Panel) */}
        <div className="w-full md:w-1/2 p-10 sm:p-14 lg:p-16 flex flex-col justify-center">
          <div className="flex items-center gap-2.5 mb-12">
            <img
              src="/oneclinic.png"
              alt="OneClinic Logo"
              className="h-12 w-auto"
            />
          </div>

          <div className="mb-10">
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 mb-3">
              Welcome back!
            </h1>
            <p className="text-[15px] text-slate-500">
              Sign in as doctor or administrator to access the portal
            </p>
          </div>

          <form className="space-y-6" onSubmit={handleLogin}>
            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
                {error}
              </div>
            )}
            
            <div className="space-y-2">
              <Label
                htmlFor="email"
                className="text-slate-700 font-medium text-[14px]"
              >
                Email
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="Enter your email"
                className="h-12 rounded-xl bg-slate-50/50 border-slate-200 focus-visible:ring-emerald-500/20 focus-visible:border-emerald-500 transition-all font-medium placeholder:text-slate-400 placeholder:font-normal text-[15px]"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="password"
                  className="text-slate-700 font-medium text-[14px]"
                >
                  Password
                </Label>
                <a
                  href="/forgot-password"
                  className="text-sm font-medium text-emerald-600 hover:text-emerald-700 transition-colors"
                >
                  Forgot password?
                </a>
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Enter your password"
                  className="h-12 rounded-xl bg-slate-50/50 border-slate-200 focus-visible:ring-emerald-500/20 focus-visible:border-emerald-500 transition-all font-medium placeholder:text-slate-400 placeholder:font-normal text-[15px] pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <div className="pt-4">
              <Button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-sm transition-colors text-[16px] disabled:opacity-50"
              >
                {loading ? "Signing in..." : "Sign In"}
              </Button>
            </div>
          </form>

          <p className="mt-10 text-center text-sm text-slate-500">
            Need help? Contact{" "}
            <a
              href="mailto:info@oneclinic.org"
              className="text-emerald-600 hover:text-emerald-700 font-medium transition-colors"
            >
              IT Support
            </a>
          </p>
        </div>

        {/* Right Section (Image Panel) */}
        <div className="hidden md:block md:w-1/2 relative bg-slate-100">
          <img
            src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?q=80&w=2000&auto=format&fit=crop"
            alt="Hospital Environment"
            className="w-full h-full object-cover grayscale contrast-[1.15] opacity-90"
          />
          <div className="absolute inset-0 bg-slate-900/5 mix-blend-multiply"></div>
        </div>
      </div>
    </div>
  );
}
