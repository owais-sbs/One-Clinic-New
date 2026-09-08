export async function handler() {
  return {
    statusCode: 200,
    body: JSON.stringify({
      message: "Reminder scheduling now runs through Supabase Cron.",
      function: "appointment-whatsapp-reminders",
      timestamp: new Date().toISOString(),
    }),
  };
}
