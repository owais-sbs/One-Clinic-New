"use client";

import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Example component showing how to access doctor ID
 * You can use this pattern in any doctor page
 */
export function DoctorIdExample() {
  const { user, getDoctorId } = useAuth();

  // Method 1: Using the helper function
  const doctorId = getDoctorId();

  // Method 2: Direct access from user object
  const doctorIdDirect = user?.doctor?.id;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Doctor Information</CardTitle>
        <CardDescription>Accessing doctor ID from localStorage</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <h3 className="font-semibold">Method 1: Using getDoctorId()</h3>
          <div className="p-3 bg-gray-50 rounded">
            <code className="text-sm">
              const doctorId = getDoctorId();
            </code>
            <p className="mt-2 text-sm">
              Result: <span className="font-mono font-bold">{doctorId || 'null'}</span>
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="font-semibold">Method 2: Direct Access</h3>
          <div className="p-3 bg-gray-50 rounded">
            <code className="text-sm">
              const doctorId = user?.doctor?.id;
            </code>
            <p className="mt-2 text-sm">
              Result: <span className="font-mono font-bold">{doctorIdDirect || 'null'}</span>
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="font-semibold">All Doctor Info</h3>
          <div className="p-3 bg-gray-50 rounded">
            <pre className="text-xs overflow-x-auto">
              {JSON.stringify(user?.doctor, null, 2)}
            </pre>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="font-semibold">Usage Example</h3>
          <div className="p-3 bg-blue-50 rounded">
            <code className="text-xs block">
              {`// In your component
const { getDoctorId } = useAuth();

// Use in API call
const fetchMyPatients = async () => {
  const doctorId = getDoctorId();
  const response = await fetch(\`/api/patients?doctor_id=\${doctorId}\`);
  const data = await response.json();
};

// Use in form submission
const handleSubmit = async (formData) => {
  const payload = {
    ...formData,
    doctor_id: getDoctorId(),
  };
  await fetch('/api/prescription/create', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};`}
            </code>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
