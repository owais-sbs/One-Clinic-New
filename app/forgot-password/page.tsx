"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Step = "email" | "otp" | "password";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setSuccess("OTP sent to your email.");
      setStep("otp");
    } catch (err: any) {
      setError(err.message || "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setSuccess("");
      setStep("password");
    } catch (err: any) {
      setError(err.message || "OTP verification failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp, newPassword }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setSuccess("Password reset successfully. Redirecting to login...");
      setTimeout(() => router.push("/login"), 2000);
    } catch (err: any) {
      setError(err.message || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  }

  const stepTitles: Record<Step, { title: string; subtitle: string }> = {
    email: { title: "Forgot Password", subtitle: "Enter your email to receive a 6-digit OTP" },
    otp: { title: "Verify OTP", subtitle: `Enter the 6-digit OTP sent to ${email}` },
    password: { title: "New Password", subtitle: "Set your new password" },
  };

  return (
    <div className="min-h-screen bg-[#f5f6f7] flex items-center justify-center p-4 sm:p-8 font-sans">
      <div className="w-full max-w-md bg-white rounded-[20px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-10 sm:p-14">
        <div className="flex items-center gap-2.5 mb-10">
          <img src="/oneclinic.png" alt="OneClinic Logo" className="h-10 w-auto" />
        </div>

        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 mb-2">
            {stepTitles[step].title}
          </h1>
          <p className="text-[14px] text-slate-500">{stepTitles[step].subtitle}</p>
        </div>

        {/* Step indicator */}
        <div className="flex gap-2 mb-8">
          {(["email", "otp", "password"] as Step[]).map((s, i) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded-full transition-colors ${
                step === s
                  ? "bg-emerald-500"
                  : i < ["email", "otp", "password"].indexOf(step)
                  ? "bg-emerald-200"
                  : "bg-slate-100"
              }`}
            />
          ))}
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
            {success}
          </div>
        )}

        {step === "email" && (
          <form onSubmit={handleSendOtp} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-slate-700 font-medium text-[14px]">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="Enter your email"
                className="h-12 rounded-xl bg-slate-50/50 border-slate-200 focus-visible:ring-emerald-500/20 focus-visible:border-emerald-500 transition-all text-[15px]"
              />
            </div>
            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-[15px] disabled:opacity-50"
            >
              {loading ? "Sending OTP..." : "Send OTP"}
            </Button>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={handleVerifyOtp} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="otp" className="text-slate-700 font-medium text-[14px]">6-Digit OTP</Label>
              <Input
                id="otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                required
                placeholder="Enter OTP"
                className="h-12 rounded-xl bg-slate-50/50 border-slate-200 focus-visible:ring-emerald-500/20 focus-visible:border-emerald-500 transition-all text-[15px] tracking-widest text-center"
              />
            </div>
            <Button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-[15px] disabled:opacity-50"
            >
              {loading ? "Verifying..." : "Verify OTP"}
            </Button>
            <button
              type="button"
              onClick={() => { setStep("email"); setOtp(""); setError(""); setSuccess(""); }}
              className="w-full text-sm text-slate-500 hover:text-slate-700 transition-colors"
            >
              Resend OTP
            </button>
          </form>
        )}

        {step === "password" && (
          <form onSubmit={handleResetPassword} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="newPassword" className="text-slate-700 font-medium text-[14px]">New Password</Label>
              <Input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                placeholder="Enter new password"
                className="h-12 rounded-xl bg-slate-50/50 border-slate-200 focus-visible:ring-emerald-500/20 focus-visible:border-emerald-500 transition-all text-[15px]"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-slate-700 font-medium text-[14px]">Confirm Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                placeholder="Confirm new password"
                className="h-12 rounded-xl bg-slate-50/50 border-slate-200 focus-visible:ring-emerald-500/20 focus-visible:border-emerald-500 transition-all text-[15px]"
              />
            </div>
            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-[15px] disabled:opacity-50"
            >
              {loading ? "Resetting..." : "Reset Password"}
            </Button>
          </form>
        )}

        <p className="mt-8 text-center text-sm text-slate-500">
          Remember your password?{" "}
          <a href="/login" className="text-emerald-600 hover:text-emerald-700 font-medium transition-colors">
            Sign in
          </a>
        </p>
      </div>
    </div>
  );
}
