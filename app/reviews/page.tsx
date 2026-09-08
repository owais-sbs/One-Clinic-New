"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useNotification } from "@/lib/notification-context";
import { Star, Loader2, Send, Heart, MessageSquare } from "lucide-react";

type PatientReview = {
  id: number;
  customer_id: number;
  doctor_id: number;
  booking_id: number | null;
  rating: number;
  review_text: string | null;
  created_at: string;
  customers?: { name: string };
  doctors?: { doctor_name: string };
};

function ReviewsContent() {
  const searchParams = useSearchParams();
  const customerId = searchParams.get("customerId");
  const doctorId = searchParams.get("doctorId");
  const bookingId = searchParams.get("bookingId");

  const { error: notifyError, success: notifySuccess } = useNotification();

  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [doctorName, setDoctorName] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (doctorId) {
      fetchDoctorName();
    } else {
      setLoading(false);
    }
  }, [doctorId]);

  const fetchDoctorName = async () => {
    try {
      const res = await fetch(`/api/doctor/${doctorId}`);
      const result = await res.json();
      if (result.success && result.data) {
        setDoctorName(result.data.doctor_name);
      }
    } catch (error) {
      console.error("Error fetching doctor:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerId || !doctorId) {
      notifyError("Missing required information");
      return;
    }

    if (rating === 0) {
      notifyError("Please select a rating");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_id: customerId,
          doctor_id: doctorId,
          booking_id: bookingId,
          rating,
          review_text: reviewText.trim() || null,
        }),
      });

      const result = await res.json();
      if (res.ok && result.success) {
        notifySuccess("Thank you for your feedback!");
        setSubmitted(true);
      } else {
        console.error("Review creation failed:", result);
        const errorMsg = result.details?.message || result.error || "Failed to submit review";
        
        // Check for specific errors
        if (errorMsg.includes("relation") && errorMsg.includes("does not exist")) {
          notifyError("Setup required: Please run the database setup script. Check SETUP_INSTRUCTIONS.md");
        } else if (errorMsg.includes("foreign key")) {
          notifyError("Invalid customer or doctor ID. Please check the link.");
        } else {
          notifyError(errorMsg);
        }
      }
    } catch {
      notifyError("Failed to submit review");
    } finally {
      setSubmitting(false);
    }
  };

  if (!customerId || !doctorId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 via-blue-50/30 to-purple-50/20 flex items-center justify-center p-6">
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl p-12 text-center max-w-sm">
          <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-gray-600">Invalid review link. Please check the URL.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 via-blue-50/30 to-purple-50/20 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-500" />
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 via-blue-50/30 to-purple-50/20 flex items-center justify-center p-6">
        {/* Ambient blobs */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-20 -left-20 w-72 h-72 bg-gradient-to-br from-teal-200/30 to-teal-300/20 rounded-full blur-3xl" />
          <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-gradient-to-tl from-purple-200/25 to-blue-200/20 rounded-full blur-3xl" />
        </div>

        <div className="relative z-10 bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl p-12 text-center max-w-md">
          <div className="bg-teal-100 p-4 rounded-full w-20 h-20 mx-auto mb-6 flex items-center justify-center">
            <Heart className="h-10 w-10 text-teal-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-3">Thank You!</h2>
          <p className="text-gray-600 mb-2">Your feedback has been submitted successfully.</p>
          <p className="text-sm text-gray-500">We appreciate you taking the time to share your experience.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-blue-50/30 to-purple-50/20 p-4 md:p-8">
      {/* Ambient blobs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-20 -left-20 w-72 h-72 bg-gradient-to-br from-teal-200/30 to-teal-300/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-gradient-to-tl from-purple-200/25 to-blue-200/20 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto">
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl p-6 md:p-10">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="bg-teal-100 p-3 rounded-2xl w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <Star className="h-8 w-8 text-teal-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Share Your Experience</h1>
            <p className="text-gray-600">
              How was your visit with {doctorName ? `Dr. ${doctorName}` : "your doctor"}?
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Rating */}
            <div className="text-center">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Rate your experience
              </label>
              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="transition-transform hover:scale-110 focus:outline-none"
                  >
                    <Star
                      className={`h-12 w-12 ${
                        star <= (hoverRating || rating)
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-gray-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
              {rating > 0 && (
                <p className="text-sm text-gray-500 mt-2">
                  {rating === 5 && "Excellent!"}
                  {rating === 4 && "Very Good!"}
                  {rating === 3 && "Good"}
                  {rating === 2 && "Fair"}
                  {rating === 1 && "Needs Improvement"}
                </p>
              )}
            </div>

            {/* Review Text */}
            <div>
              <label htmlFor="review" className="block text-sm font-medium text-gray-700 mb-2">
                Tell us more (optional)
              </label>
              <textarea
                id="review"
                rows={5}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Share your thoughts about your visit..."
                className="w-full px-4 py-3 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-teal-500 focus:border-transparent resize-none"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={submitting || rating === 0}
              className="w-full bg-teal-500 hover:bg-teal-600 text-white font-medium py-3 px-6 rounded-2xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="h-5 w-5" />
                  Submit Review
                </>
              )}
            </button>
          </form>

          {/* Footer */}
          <p className="text-center text-xs text-gray-400 mt-6">
            Your feedback helps us improve our services
          </p>
        </div>
      </div>
    </div>
  );
}

export default function ReviewsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gradient-to-br from-teal-50 via-blue-50/30 to-purple-50/20 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-teal-500" />
        </div>
      }
    >
      <ReviewsContent />
    </Suspense>
  );
}
