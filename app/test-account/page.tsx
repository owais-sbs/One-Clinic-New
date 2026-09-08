"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function TestAccountPage() {
  const [testResult, setTestResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const runTest = async () => {
    setLoading(true);
    setTestResult(null);
    
    try {
      const response = await fetch('/api/account/test-db');
      const data = await response.json();
      setTestResult(data);
    } catch (error: any) {
      setTestResult({
        error: 'Failed to run test',
        details: error.message
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-8 max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle>Database Connection Test</CardTitle>
          <CardDescription>
            Test if the accounts, roles, and account_roles tables are accessible
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button 
            onClick={runTest} 
            disabled={loading}
            className="w-full"
          >
            {loading ? 'Running Tests...' : 'Run Database Tests'}
          </Button>

          {testResult && (
            <div className="mt-6 space-y-4">
              {/* Summary */}
              {testResult.summary && (
                <div className={`p-4 rounded-lg ${
                  testResult.summary.allPassed 
                    ? 'bg-green-50 border border-green-200' 
                    : 'bg-red-50 border border-red-200'
                }`}>
                  <h3 className="font-semibold text-lg mb-2">
                    {testResult.summary.allPassed ? '✅ All Tests Passed!' : '❌ Some Tests Failed'}
                  </h3>
                  <p className="text-sm">
                    Passed: {testResult.summary.passed} / {testResult.summary.total}
                  </p>
                  {testResult.recommendation && (
                    <p className="mt-2 text-sm font-medium">
                      📝 {testResult.recommendation}
                    </p>
                  )}
                </div>
              )}

              {/* Individual Test Results */}
              <div className="space-y-3">
                <h4 className="font-semibold">Test Results:</h4>
                {testResult.tests?.map((test: any, index: number) => (
                  <div 
                    key={index}
                    className={`p-3 rounded border ${
                      test.status === 'PASS' 
                        ? 'bg-green-50 border-green-200' 
                        : 'bg-red-50 border-red-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium">{test.name}</span>
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${
                        test.status === 'PASS' 
                          ? 'bg-green-200 text-green-800' 
                          : 'bg-red-200 text-red-800'
                      }`}>
                        {test.status}
                      </span>
                    </div>
                    <div className="text-sm text-gray-600">
                      Status Code: {test.statusCode}
                    </div>
                    {test.error && (
                      <div className="mt-2 text-sm text-red-600">
                        <strong>Error:</strong>
                        <pre className="mt-1 p-2 bg-red-100 rounded overflow-x-auto text-xs">
                          {typeof test.error === 'string' 
                            ? test.error 
                            : JSON.stringify(test.error, null, 2)}
                        </pre>
                      </div>
                    )}
                    {test.data && test.name.includes('Roles') && (
                      <div className="mt-2 text-sm">
                        <strong>Roles Found:</strong>
                        <pre className="mt-1 p-2 bg-gray-100 rounded overflow-x-auto text-xs">
                          {JSON.stringify(test.data, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Instructions */}
              {testResult.summary && !testResult.summary.allPassed && (
                <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <h4 className="font-semibold mb-2">🔧 How to Fix:</h4>
                  <ol className="list-decimal list-inside space-y-2 text-sm">
                    <li>Open Supabase Dashboard</li>
                    <li>Go to SQL Editor</li>
                    <li>Copy the SQL from: <code className="bg-blue-100 px-1 rounded">database/migrations/enable_rls_policies.sql</code></li>
                    <li>Paste and run the SQL</li>
                    <li>Come back here and click "Run Database Tests" again</li>
                  </ol>
                </div>
              )}

              {/* Raw Response */}
              <details className="mt-4">
                <summary className="cursor-pointer font-medium text-sm text-gray-600 hover:text-gray-900">
                  Show Raw Response
                </summary>
                <pre className="mt-2 p-4 bg-gray-100 rounded overflow-x-auto text-xs">
                  {JSON.stringify(testResult, null, 2)}
                </pre>
              </details>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Instructions Card */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>What This Test Does</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>This test checks if your database is properly configured for account creation:</p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>Accounts Table:</strong> Can read and insert records</li>
            <li><strong>Roles Table:</strong> Can read roles (admin, doctor)</li>
            <li><strong>Account Roles Table:</strong> Can read role mappings</li>
          </ul>
          <p className="mt-4 text-gray-600">
            If any test fails, you need to enable RLS policies in Supabase.
            See <code className="bg-gray-100 px-1 rounded">TROUBLESHOOTING_ACCOUNT_ERROR.md</code> for detailed instructions.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
