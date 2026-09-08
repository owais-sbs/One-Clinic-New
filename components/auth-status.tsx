"use client";

import { useAuth } from "@/lib/auth-context";
import { Shield, User } from "lucide-react";

export function AuthStatus() {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return (
      <div className="fixed bottom-4 right-4 bg-red-50 border border-red-200 rounded-lg p-3 shadow-lg">
        <div className="flex items-center gap-2 text-red-600">
          <Shield className="h-4 w-4" />
          <span className="text-sm font-medium">Not Authenticated</span>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 bg-green-50 border border-green-200 rounded-lg p-3 shadow-lg">
      <div className="flex items-center gap-2 text-green-600">
        <User className="h-4 w-4" />
        <div className="text-sm">
          <div className="font-medium">{user?.email}</div>
          <div className="text-xs text-green-500">Role: {user?.role}</div>
        </div>
      </div>
    </div>
  );
}
