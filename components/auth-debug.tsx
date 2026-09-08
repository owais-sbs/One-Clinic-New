"use client";

import { useAuth } from "@/lib/auth-context";
import { useEffect, useState } from "react";

export function AuthDebug() {
  const { user, getDoctorId } = useAuth();
  const [localStorageData, setLocalStorageData] = useState<any>(null);

  useEffect(() => {
    // Get data from localStorage
    const userData = localStorage.getItem('user');
    const doctorId = localStorage.getItem('doctor_id');
    const token = localStorage.getItem('auth_token');

    setLocalStorageData({
      user: userData ? JSON.parse(userData) : null,
      doctor_id: doctorId,
      token: token ? token.substring(0, 20) + '...' : null,
    });
  }, []);

  return (
    <div className="fixed bottom-4 left-4 bg-white border-2 border-red-500 rounded-lg p-4 shadow-lg max-w-md z-50">
      <h3 className="font-bold text-red-600 mb-2">🔍 Auth Debug Info</h3>
      
      <div className="space-y-2 text-xs">
        <div>
          <strong>Current User Role:</strong> 
          <span className={`ml-2 px-2 py-1 rounded ${user?.role === 'admin' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
            {user?.role || 'Not logged in'}
          </span>
        </div>
        
        <div>
          <strong>Email:</strong> {user?.email || 'N/A'}
        </div>
        
        <div>
          <strong>Doctor ID:</strong> {getDoctorId() || 'N/A'}
        </div>
        
        <div>
          <strong>Account ID:</strong> {user?.account_id || 'N/A'}
        </div>

        <details className="mt-2">
          <summary className="cursor-pointer font-semibold">localStorage Data</summary>
          <pre className="mt-2 p-2 bg-gray-100 rounded text-xs overflow-auto max-h-40">
            {JSON.stringify(localStorageData, null, 2)}
          </pre>
        </details>
      </div>

      <div className="mt-3 text-xs text-gray-600">
        <p>If you're a doctor but can access admin pages, your role might be set incorrectly.</p>
      </div>
    </div>
  );
}
