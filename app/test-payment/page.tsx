'use client';

import { useState } from 'react';

export default function TestPaymentPage() {
  const [testResults, setTestResults] = useState<any>({});
  const [loading, setLoading] = useState(false);

  const testConnection = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/payment/test-connection');
      const result = await response.json();
      setTestResults((prev: any) => ({ ...prev, connection: result }));
    } catch (error: any) {
      setTestResults((prev: any) => ({ ...prev, connection: { error: error.message } }));
    }
    setLoading(false);
  };

  const testManualSave = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/payment/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          booking_id: 1,
          amount: 500,
          currency: 'INR',
          payment_status: 'Paid',
          transaction_reference: 'test_order_' + Date.now(),
        }),
      });
      const result = await response.json();
      setTestResults((prev: any) => ({ ...prev, manualSave: result }));
    } catch (error: any) {
      setTestResults((prev: any) => ({ ...prev, manualSave: { error: error.message } }));
    }
    setLoading(false);
  };

  const fetchAllPayments = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/payment/getall');
      const result = await response.json();
      setTestResults((prev: any) => ({ ...prev, allPayments: result }));
    } catch (error: any) {
      setTestResults((prev: any) => ({ ...prev, allPayments: { error: error.message } }));
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Payment Table Debug Tool</h1>

        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Test Actions</h2>
          <div className="space-y-3">
            <button
              onClick={testConnection}
              disabled={loading}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-medium py-3 px-4 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              1. Test Database Connection
            </button>

            <button
              onClick={testManualSave}
              disabled={loading}
              className="w-full bg-green-500 hover:bg-green-600 text-white font-medium py-3 px-4 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              2. Test Manual Payment Save
            </button>

            <button
              onClick={fetchAllPayments}
              disabled={loading}
              className="w-full bg-purple-500 hover:bg-purple-600 text-white font-medium py-3 px-4 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              3. Fetch All Payments
            </button>
          </div>
        </div>

        {Object.keys(testResults).length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">Test Results</h2>
            <div className="space-y-4">
              {Object.entries(testResults).map(([key, value]) => (
                <div key={key} className="border border-gray-200 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-700 mb-2 capitalize">
                    {key.replace(/([A-Z])/g, ' $1').trim()}
                  </h3>
                  <pre className="bg-gray-50 p-3 rounded text-xs overflow-auto max-h-96">
                    {JSON.stringify(value, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mt-6">
          <h3 className="font-semibold text-yellow-800 mb-2">Instructions:</h3>
          <ol className="list-decimal list-inside space-y-2 text-sm text-yellow-700">
            <li>Click "Test Database Connection" to verify the payment_status table exists</li>
            <li>Click "Test Manual Payment Save" to try inserting a test record</li>
            <li>Click "Fetch All Payments" to see all payment records</li>
            <li>Check the results below for any errors</li>
            <li>Open browser console (F12) for detailed logs</li>
          </ol>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mt-6">
          <h3 className="font-semibold text-blue-800 mb-2">Common Issues:</h3>
          <ul className="list-disc list-inside space-y-2 text-sm text-blue-700">
            <li>Table name mismatch - Check if table is named "payment_status"</li>
            <li>Schema mismatch - Verify schema is "doctor_booking_system"</li>
            <li>Permission issues - Check Supabase RLS policies</li>
            <li>Column mismatch - Ensure all columns exist with correct types</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
