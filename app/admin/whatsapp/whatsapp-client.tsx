"use client";

import { useNotification } from "@/lib/notification-context";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type SafeConfig = {
  configured: boolean;
  owner_phone: string;
  admin_phone: string;
  session_name: string;
  is_enabled: boolean;
};

export function WhatsAppClient({
  initialSafe,
  initialStatus,
}: {
  initialSafe: SafeConfig;
  initialStatus: string;
}) {
  const router = useRouter();
  const { error: notifyError, success: notifySuccess } = useNotification();
  const [saving, setSaving] = useState(false);
  const [starting, setStarting] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [status, setStatus] = useState<string>(initialStatus);
  const [qrData, setQrData] = useState<string | null>(null);
  const [qrMime, setQrMime] = useState<string>("image/png");
  /** Bumps on each successful QR fetch so the <img> remounts even if base64 is unchanged. */
  const [qrRenderKey, setQrRenderKey] = useState(0);
  const [formData, setFormData] = useState({
    owner_phone: initialSafe.owner_phone,
    admin_phone: initialSafe.admin_phone,
    session_name: initialSafe.session_name,
  });

  useEffect(() => {
    setStatus(initialStatus);
  }, [initialStatus]);

  useEffect(() => {
    setFormData({
      owner_phone: initialSafe.owner_phone,
      admin_phone: initialSafe.admin_phone,
      session_name: initialSafe.session_name,
    });
  }, [initialSafe]);

  const fetchStatus = async () => {
    const res = await fetch("/api/whatsapp/session/status");
    const result = await res.json();
    if (res.ok && result?.data?.status) {
      setStatus(String(result.data.status));
    }
  };

  const fetchQr = async () => {
    const res = await fetch("/api/whatsapp/session/qr");
    const result = await res.json();
    if (res.ok && result?.data) {
      setQrData(result.data);
      setQrMime(result.mimetype || "image/png");
    } else {
      setQrData(null);
    }
  };

  const saveConfig = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/whatsapp/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          owner_phone: formData.owner_phone,
          admin_phone: formData.admin_phone,
          session_name: formData.session_name,
        }),
      });
      const result = await res.json();
      if (!res.ok) {
        notifyError(result.error || "Failed to save settings");
        return;
      }
      notifySuccess("Settings saved");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const startSession = async () => {
    setStarting(true);
    try {
      const res = await fetch("/api/whatsapp/session/start", { method: "POST" });
      const result = await res.json();
      if (!res.ok) {
        notifyError(result.error || "Failed to start session");
        return;
      }
      await fetchStatus();
      await fetchQr();
    } finally {
      setStarting(false);
    }
  };

  const restartSession = async () => {
    setRestarting(true);
    try {
      const res = await fetch("/api/whatsapp/session/restart", { method: "POST" });
      const result = await res.json();
      if (!res.ok) {
        notifyError(result.error || "Failed to restart session");
        return;
      }
      await fetchStatus();
      await fetchQr();
    } finally {
      setRestarting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-text-primary">
          WhatsApp Integration
        </h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Manage the WhatsApp connection: session name, optional owner phone, and QR pairing.
        </p>
      </div>

      {!initialSafe.configured && (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          The messaging gateway is not configured yet. Set the gateway URL and API key in
          your server environment (recommended), or store them securely in the database using a
          trusted channel. They are never shown in the admin UI or API responses.
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Settings</CardTitle>
          <CardDescription>
            Session name and owner phone. Gateway credentials are configured on the server only.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>Session name</Label>
              <Input
                value={formData.session_name}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, session_name: e.target.value }))
                }
                placeholder="default"
              />
            </div>
            <div className="grid gap-2">
              <Label>Owner phone (optional)</Label>
              <Input
                value={formData.owner_phone}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, owner_phone: e.target.value }))
                }
                placeholder="9198xxxxxxx"
              />
            </div>
            <div className="grid gap-2 md:col-span-2">
              <Label>Admin phone (optional)</Label>
              <Input
                value={formData.admin_phone}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, admin_phone: e.target.value }))
                }
                placeholder="9198xxxxxxx"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <Button onClick={saveConfig} disabled={saving}>
              {saving ? "Saving..." : "Save settings"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Session</CardTitle>
          <CardDescription>Current status: {status}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button onClick={startSession} disabled={starting || !initialSafe.configured}>
              {starting ? "Starting..." : "Start session"}
            </Button>
            <Button
              variant="outline"
              onClick={restartSession}
              disabled={restarting || !initialSafe.configured}
            >
              {restarting ? "Restarting..." : "Restart session"}
            </Button>
            <Button variant="outline" onClick={fetchStatus}>
              Refresh status
            </Button>
            <Button variant="outline" onClick={fetchQr}>
              Refresh QR
            </Button>
          </div>
          {qrData ? (
            <div className="rounded-md border p-4 bg-white inline-block">
              <img
                key={qrRenderKey}
                src={`data:${qrMime};base64,${qrData}`}
                alt="WhatsApp QR"
                className="h-64 w-64 object-contain"
              />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No QR code yet. Start the session, then refresh the QR.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
