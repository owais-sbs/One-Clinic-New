"use client";

import { useEffect, useState } from "react";
import { Star, Loader2, MessageSquare, User, Stethoscope, Calendar, Globe } from "lucide-react";
import { motion } from "framer-motion";
import Image from "next/image";

interface PatientReview {
  id: number;
  customer_id: number;
  doctor_id: number;
  booking_id: number | null;
  rating: number;
  review_text: string | null;
  created_at: string;
  customers?: { name: string; mobile: string };
  doctors?: { doctor_name: string };
}

interface GoogleReview {
  id: number;
  author_name: string;
  author_photo?: string;
  rating: number;
  text: string;
  time: number;
  relative_time: string;
}

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<PatientReview[]>([]);
  const [googleReviews, setGoogleReviews] = useState<GoogleReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterRating, setFilterRating] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"all" | "patient" | "google">("all");
  const [googleSummary, setGoogleSummary] = useState<{ rating: number; total_ratings: number } | null>(null);

  useEffect(() => {
    fetchReviews();
    fetchGoogleReviews();
  }, []);

  const fetchReviews = async () => {
    try {
      const response = await fetch("/api/reviews/getall");
      const result = await response.json();
      if (result.success) {
        setReviews(result.data);
      }
    } catch (error) {
      console.error("Error fetching reviews:", error);
    }
  };

  const fetchGoogleReviews = async () => {
    try {
      const response = await fetch("/api/reviews/google");
      const result = await response.json();
      if (result.success) {
        setGoogleReviews(result.data);
        setGoogleSummary(result.summary);
      }
    } catch (error) {
      console.error("Error fetching Google reviews:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString("en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const formatGoogleDate = (timestamp: number) =>
    new Date(timestamp * 1000).toLocaleDateString("en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const getDisplayReviews = () => {
    if (activeTab === "patient") {
      return { patient: filterRating ? reviews.filter((r) => r.rating === filterRating) : reviews, google: [] };
    }
    if (activeTab === "google") {
      return { patient: [], google: filterRating ? googleReviews.filter((r) => r.rating === filterRating) : googleReviews };
    }
    return {
      patient: filterRating ? reviews.filter((r) => r.rating === filterRating) : reviews,
      google: filterRating ? googleReviews.filter((r) => r.rating === filterRating) : googleReviews,
    };
  };

  const displayReviews = getDisplayReviews();
  const allReviews = [...reviews, ...googleReviews];
  const totalReviews = allReviews.length;

  const averageRating =
    totalReviews > 0
      ? (allReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1)
      : "0.0";

  const ratingCounts = [5, 4, 3, 2, 1].map((rating) => ({
    rating,
    count: allReviews.filter((r) => r.rating === rating).length,
  }));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-teal-500" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Patient Reviews</h2>
          <p className="text-gray-500 mt-1">View and manage patient feedback</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-lg border border-gray-200 shadow-sm p-6"
        >
          <div className="flex items-center gap-3">
            <div className="bg-yellow-100 p-3 rounded-xl">
              <Star className="h-6 w-6 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Average Rating</p>
              <p className="text-2xl font-bold text-gray-900">{averageRating}</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-lg border border-gray-200 shadow-sm p-6"
        >
          <div className="flex items-center gap-3">
            <div className="bg-teal-100 p-3 rounded-xl">
              <MessageSquare className="h-6 w-6 text-teal-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Reviews</p>
              <p className="text-2xl font-bold text-gray-900">{totalReviews}</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-lg border border-gray-200 shadow-sm p-6"
        >
          <div className="flex items-center gap-3">
            <div className="bg-green-100 p-3 rounded-xl">
              <Star className="h-6 w-6 text-green-600 fill-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">5-Star Reviews</p>
              <p className="text-2xl font-bold text-gray-900">
                {ratingCounts.find((r) => r.rating === 5)?.count || 0}
              </p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-lg border border-gray-200 shadow-sm p-6"
        >
          <div className="flex items-center gap-3">
            <div className="bg-blue-100 p-3 rounded-xl">
              <Globe className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Google Reviews</p>
              <p className="text-2xl font-bold text-gray-900">{googleReviews.length}</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Tabs */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-white rounded-lg border border-gray-200 shadow-sm p-6"
      >
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "all"
                ? "bg-teal-500 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            All Reviews ({totalReviews})
          </button>
          <button
            onClick={() => setActiveTab("patient")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "patient"
                ? "bg-teal-500 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Patient Reviews ({reviews.length})
          </button>
          <button
            onClick={() => setActiveTab("google")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1 ${
              activeTab === "google"
                ? "bg-teal-500 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            <Globe className="h-4 w-4" />
            Google Reviews ({googleReviews.length})
          </button>
        </div>
        <h3 className="text-lg font-semibold mb-4 text-gray-900">Filter by Rating</h3>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFilterRating(null)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filterRating === null
                ? "bg-teal-500 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            All ({totalReviews})
          </button>
          {ratingCounts.map(({ rating, count }) => (
            <button
              key={rating}
              onClick={() => setFilterRating(rating)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1 ${
                filterRating === rating
                  ? "bg-teal-500 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {rating} <Star className="h-3.5 w-3.5 fill-current" /> ({count})
            </button>
          ))}
        </div>
      </motion.div>

      {/* Reviews List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-white rounded-lg border border-gray-200 shadow-sm p-6"
      >
        <h3 className="text-lg font-semibold mb-5 text-gray-900">
          Reviews ({displayReviews.patient.length + displayReviews.google.length})
        </h3>

        {displayReviews.patient.length === 0 && displayReviews.google.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-40" />
            <p>No reviews found</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Patient Reviews */}
            {displayReviews.patient.map((review, index) => (
              <motion.div
                key={`patient-${review.id}`}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.05 * index }}
                className="p-5 rounded-lg border border-gray-200 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-4 w-4 ${
                              star <= review.rating
                                ? "fill-yellow-400 text-yellow-400"
                                : "text-gray-300"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-sm font-semibold text-gray-900">
                        {review.rating}.0
                      </span>
                      <span className="text-xs bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full">
                        Patient Review
                      </span>
                    </div>

                    <div className="flex items-center gap-4 text-sm text-gray-600 mb-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <User className="h-4 w-4 text-gray-400" />
                        <span className="font-medium">{review.customers?.name || "Unknown Patient"}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Stethoscope className="h-4 w-4 text-gray-400" />
                        <span>Dr. {review.doctors?.doctor_name || "Unknown"}</span>
                      </div>
                      {review.booking_id && (
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-4 w-4 text-gray-400" />
                          <span className="text-xs font-mono bg-gray-100 px-2 py-0.5 rounded">
                            Booking #{review.booking_id}
                          </span>
                        </div>
                      )}
                    </div>

                    {review.review_text && (
                      <p className="text-gray-700 mt-3 leading-relaxed">{review.review_text}</p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <div className="flex items-center gap-1 text-xs text-gray-400">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDate(review.created_at)}
                    </div>
                  </div>
                </div>

                {review.customers?.mobile && (
                  <div className="text-xs text-gray-400 mt-2 pt-2 border-t border-gray-100">
                    Contact: {review.customers.mobile}
                  </div>
                )}
              </motion.div>
            ))}

            {/* Google Reviews */}
            {displayReviews.google.map((review, index) => (
              <motion.div
                key={`google-${review.id}`}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.05 * (index + displayReviews.patient.length) }}
                className="p-5 rounded-lg border border-blue-200 bg-blue-50/30 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-4 w-4 ${
                              star <= review.rating
                                ? "fill-yellow-400 text-yellow-400"
                                : "text-gray-300"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-sm font-semibold text-gray-900">
                        {review.rating}.0
                      </span>
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Globe className="h-3 w-3" />
                        Google Review
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-sm text-gray-600 mb-2">
                      {review.author_photo && (
                        <Image
                          src={review.author_photo}
                          alt={review.author_name}
                          width={32}
                          height={32}
                          className="rounded-full"
                        />
                      )}
                      <div className="flex items-center gap-1.5">
                        <User className="h-4 w-4 text-gray-400" />
                        <span className="font-medium">{review.author_name}</span>
                      </div>
                    </div>

                    {review.text && (
                      <p className="text-gray-700 mt-3 leading-relaxed">{review.text}</p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <div className="flex items-center gap-1 text-xs text-gray-400">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatGoogleDate(review.time)}
                    </div>
                    <div className="text-xs text-gray-400 mt-1">
                      {review.relative_time}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
