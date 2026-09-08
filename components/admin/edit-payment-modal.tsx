"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useNotification } from "@/lib/notification-context";

interface EditPaymentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  booking: {
    id: number;
    booking_reference: string | null;
    customer_name: string;
    payment_status: string | null;
    amount: number | null;
    currency: string | null;
  } | null;
  onSuccess: () => void;
}

export function EditPaymentModal({
  open,
  onOpenChange,
  booking,
  onSuccess,
}: EditPaymentModalProps) {
  const { success, error } = useNotification();
  const [status, setStatus] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (open && booking) {
      setStatus(booking.payment_status || "Pending");
      setAmount(booking.amount != null ? String(booking.amount) : "");
    }
  }, [open, booking]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking) return;

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/payment/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_id: booking.id,
          payment_status: status,
          amount: status === "Free" ? 0 : parseFloat(amount) || 0,
          currency: booking.currency || "INR",
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to update payment");
      }

      success("Payment details updated successfully");
      onSuccess();
      onOpenChange(false);
    } catch (err: any) {
      console.error(err);
      error(err.message || "Failed to update payment details");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Payment Details</DialogTitle>
          <DialogDescription>
            Update payment status and amount paid for this booking.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="space-y-1 text-left">
            <Label className="text-muted-foreground text-xs">Booking Ref</Label>
            <p className="font-mono font-semibold text-sm">
              {booking?.booking_reference || `BK${String(booking?.id).padStart(6, "0")}`}
            </p>
          </div>
          <div className="space-y-1 text-left">
            <Label className="text-muted-foreground text-xs">Patient Name</Label>
            <p className="font-semibold text-sm">{booking?.customer_name}</p>
          </div>

          <div className="space-y-2 text-left">
            <Label htmlFor="payment_status">Payment Status</Label>
            <Select
              value={status}
              onValueChange={(val) => {
                setStatus(val);
                if (val === "Free") {
                  setAmount("0");
                }
              }}
            >
              <SelectTrigger id="payment_status" className="bg-white">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent className="z-50">
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Paid">Paid</SelectItem>
                <SelectItem value="Free">Free</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2 text-left">
            <Label htmlFor="amount">Amount Paid ({booking?.currency || "INR"})</Label>
            <Input
              id="amount"
              type="number"
              step="any"
              disabled={status === "Free"}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount"
              className="bg-white"
            />
          </div>

          <DialogFooter className="pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-teal-500 hover:bg-teal-600 text-white"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
