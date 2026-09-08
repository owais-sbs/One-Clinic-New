"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { Eye, EyeOff, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PortalBrand } from "@/components/brand/portal-brand";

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
    <div className="min-h-screen portal-bg flex items-center justify-center p-4 sm:p-8 font-sans">
      <div className="absolute inset-0 portal-bg-overlay pointer-events-none" />

      <div className="relative z-10 w-full max-w-5xl lg:w-[78%] flex flex-col md:flex-row portal-card overflow-hidden min-h-[600px] animate-portal-fade-up !rounded-[24px] !transform-none hover:!transform-none">
        {/* Left Section (Login Panel) */}
        <div className="w-full md:w-1/2 p-10 sm:p-14 lg:p-16 flex flex-col justify-center bg-white/95">
          <div className="mb-12">
            <PortalBrand logoHeight={130} />
          </div>

          <div className="mb-10">
            <h1 className="text-3xl font-bold tracking-tight text-text-primary mb-3">
              Welcome back!
            </h1>
            <p className="text-[15px] text-text-secondary">
              Sign in as doctor or administrator to access the portal
            </p>
          </div>

          <form className="space-y-6" onSubmit={handleLogin}>
            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm animate-portal-fade-in">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email" className="text-text-primary font-medium text-[14px]">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="Enter your email"
                className="h-12 rounded-xl bg-muted/40 border-border focus-visible:ring-primary/20 focus-visible:border-primary transition-all font-medium placeholder:text-text-muted placeholder:font-normal text-[15px]"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-text-primary font-medium text-[14px]">
                  Password
                </Label>
                <a
                  href="/forgot-password"
                  className="text-sm font-medium text-primary hover:text-primary-hover transition-colors"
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
                  className="h-12 rounded-xl bg-muted/40 border-border focus-visible:ring-primary/20 focus-visible:border-primary transition-all font-medium placeholder:text-text-muted placeholder:font-normal text-[15px] pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors"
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
                className="portal-pill-btn w-full h-12 rounded-full bg-[#1e293b] hover:bg-[#0f172a] text-white font-semibold shadow-md transition-all text-[16px] disabled:opacity-50"
              >
                {loading ? "Signing in..." : "Sign In"}
                {!loading && <ArrowRight className="portal-arrow h-4 w-4" />}
              </Button>
            </div>
          </form>

          <p className="mt-10 text-center text-sm text-text-muted">
            Need help? Contact{" "}
            <a
              href="mailto:info@oneclinic.org"
              className="text-primary hover:text-primary-hover font-medium transition-colors"
            >
              IT Support
            </a>
          </p>
        </div>

        {/* Right Section (Background Panel) */}
        <div className="hidden md:block md:w-1/2 relative overflow-hidden">
          <img
            src="/background.png"
            alt="One Clinic"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-blue-600/10 via-transparent to-primary/5" />
          <div className="absolute bottom-10 left-10 right-10 text-white">
            <p className="text-2xl font-bold drop-shadow-sm">Better Care.</p>
            <p className="text-2xl font-bold text-blue-100 drop-shadow-sm">Healthier Tomorrow.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
