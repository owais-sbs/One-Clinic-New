import { PaymentsOverview } from "@/components/admin/payments-overview";

export default function AdminPaymentsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-text-primary">Payments</h2>
        <p className="text-muted-foreground mt-2">
          Payment status and amounts collected per booking, plus checkout funnel drop-offs.
        </p>
      </div>
      <PaymentsOverview />
    </div>
  );
}
