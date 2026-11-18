import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { reviewService } from "../services/api";
import { ReviewCard } from "../components/ReviewCard";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { ErrorMessage } from "../components/ErrorMessage";
import { User, MessageSquare, Store, Compass, ArrowRight } from "lucide-react";

export const CustomerDashboard = () => {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchMyReviews = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await reviewService.getMyReviews();
      setReviews(data.reviews || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load your reviews");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyReviews();
  }, []);

  const handleDeleteReview = async (id) => {
    if (window.confirm("Are you sure you want to remove your review?")) {
      try {
        await reviewService.delete(id);
        setReviews(reviews.filter((r) => (r._id || r.id) !== id));
      } catch (err) {
        alert(err.response?.data?.message || "Failed to delete review");
      }
    }
  };

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-3xl p-6 sm:p-8 text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-extrabold tracking-wider bg-white/20 px-3 py-1 rounded-full">
            Customer Dashboard
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-2 tracking-tight">
            Welcome back, {user?.name}!
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-1">
            Browse neighborhood businesses, discover products, and manage your reviews.
          </p>
        </div>

        <Link
          to="/businesses"
          className="bg-white text-blue-600 hover:bg-blue-50 font-bold px-5 py-2.5 rounded-xl shadow-xs transition text-xs flex items-center space-x-1.5 flex-shrink-0"
        >
          <Compass className="w-4 h-4" />
          <span>Explore Directory</span>
        </Link>
      </div>

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xl font-extrabold text-slate-900">{reviews.length}</span>
            <span className="text-xs text-slate-500 block font-medium">Reviews Submitted</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xl font-extrabold text-slate-900">6+</span>
            <span className="text-xs text-slate-500 block font-medium">Categories Active</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
            <User className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xl font-extrabold text-slate-900">Verified</span>
            <span className="text-xs text-slate-500 block font-medium">Customer Account</span>
          </div>
        </div>
      </div>

      {/* My Reviews Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <MessageSquare className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Your Reviews & Feedback</h2>
          </div>
        </div>

        {error && <ErrorMessage message={error} onRetry={fetchMyReviews} />}

        {loading ? (
          <LoadingSpinner message="Loading your submitted feedback..." />
        ) : reviews.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center">
            <p className="text-sm text-slate-500">You haven't posted any reviews yet.</p>
            <Link
              to="/businesses"
              className="inline-flex items-center space-x-1 mt-3 text-xs font-bold text-blue-600 hover:underline"
            >
              <span>Find a local business to review</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews.map((rev) => (
              <ReviewCard
                key={rev._id || rev.id}
                review={rev}
                canDelete={true}
                onDelete={handleDeleteReview}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
