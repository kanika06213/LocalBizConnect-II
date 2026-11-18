import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { businessService, reviewService } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { ProductCard } from "../components/ProductCard";
import { ReviewCard } from "../components/ReviewCard";
import { ReviewModal } from "../components/ReviewModal";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { ErrorMessage } from "../components/ErrorMessage";
import {
  Star,
  MapPin,
  Phone,
  Mail,
  User,
  PlusCircle,
  Package,
  MessageSquare,
  ArrowLeft,
  CheckCircle2
} from "lucide-react";

export const BusinessDetailsPage = () => {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  const fetchBusiness = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await businessService.getById(id);
      setBusiness(data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load business details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBusiness();
  }, [id]);

  const handleReviewSave = async (reviewData) => {
    await reviewService.create(id, reviewData);
    await fetchBusiness(); // Refetch to recalculate rating via MongoDB aggregation
  };

  const handleDeleteReview = async (reviewId) => {
    if (window.confirm("Are you sure you want to delete this review?")) {
      await reviewService.delete(reviewId);
      await fetchBusiness();
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner message="Fetching business and catalog from MongoDB..." />
      </div>
    );
  }

  if (error || !business) {
    return (
      <div className="max-w-xl mx-auto my-12 p-6">
        <ErrorMessage message={error || "Business profile not found"} onRetry={fetchBusiness} />
        <Link to="/businesses" className="inline-flex items-center space-x-1 text-sm font-semibold text-blue-600 mt-4">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to directory</span>
        </Link>
      </div>
    );
  }

  const imageUrl = business.image
    ? business.image.startsWith("http")
      ? business.image
      : `http://localhost:5000${business.image}`
    : "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80";

  const rating = business.averageRating || 0;
  const reviewCount = business.reviewCount || 0;
  const isOwner = user && (business.owner?._id === user.id || business.owner === user.id || user.role === "admin");

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Back button */}
      <div>
        <Link
          to="/businesses"
          className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Businesses</span>
        </Link>
      </div>

      {/* Hero Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        {/* Banner Image */}
        <div className="h-64 sm:h-80 w-full relative bg-slate-900">
          <img
            src={imageUrl}
            alt={business.name}
            className="w-full h-full object-cover opacity-90"
            onError={(e) => {
              e.target.src = "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80";
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent"></div>

          {/* Category & Status Badges */}
          <div className="absolute top-4 left-4 flex items-center space-x-2">
            <span className="bg-white/90 backdrop-blur text-slate-900 text-xs font-bold px-3 py-1 rounded-full shadow-sm">
              {business.category}
            </span>
            <span className="bg-emerald-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm flex items-center space-x-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Verified Local Business</span>
            </span>
          </div>

          {/* Title & Stats placed over banner */}
          <div className="absolute bottom-6 left-6 right-6 text-white flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">{business.name}</h1>
              <div className="flex items-center space-x-2 mt-2 text-xs sm:text-sm text-slate-300">
                <MapPin className="w-4 h-4 text-slate-400" />
                <span>{business.address} • {business.city || "Downtown"}</span>
              </div>
            </div>

            {/* Rating Box */}
            <div className="bg-white/95 backdrop-blur text-slate-900 px-4 py-2.5 rounded-2xl flex items-center space-x-3 shadow-md flex-shrink-0">
              <div className="p-2 bg-amber-50 rounded-xl">
                <Star className="w-6 h-6 fill-amber-400 text-amber-400" />
              </div>
              <div>
                <span className="text-xl font-extrabold">{rating > 0 ? rating.toFixed(1) : "New"}</span>
                <span className="text-xs text-slate-400 block font-medium">{reviewCount} reviews</span>
              </div>
            </div>
          </div>
        </div>

        {/* Contact and Details Strip */}
        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6 bg-slate-50/50">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">About the Business</span>
            <p className="text-sm text-slate-600 leading-relaxed">{business.description}</p>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Direct Contact</span>
            <div className="space-y-1.5 text-xs text-slate-700 font-semibold">
              <div className="flex items-center space-x-2">
                <Phone className="w-4 h-4 text-blue-600" />
                <span>{business.phone}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Mail className="w-4 h-4 text-blue-600" />
                <span>{business.email}</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Owner / Proprietor</span>
            <div className="flex items-center space-x-2 text-xs text-slate-700">
              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                <User className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold block">{business.owner?.name || "Business Owner"}</span>
                <span className="text-slate-400 text-[11px]">{business.owner?.email || ""}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Catalog / Products & Services Section */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Package className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Products & Services</h2>
            <span className="text-xs font-bold bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-full">
              {business.products?.length || 0}
            </span>
          </div>

          {isOwner && (
            <Link
              to="/seller/dashboard"
              className="text-xs font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 px-3 py-1.5 rounded-xl transition"
            >
              Manage Catalog in Dashboard
            </Link>
          )}
        </div>

        {business.products?.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center">
            <p className="text-sm text-slate-500">No products or services listed yet for this business.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {business.products.map((prod) => (
              <ProductCard key={prod._id || prod.id} product={prod} />
            ))}
          </div>
        )}
      </section>

      {/* Reviews & Ratings Section */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <MessageSquare className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Customer Reviews</h2>
            <span className="text-xs font-bold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">
              {reviewCount}
            </span>
          </div>

          {isAuthenticated ? (
            <button
              onClick={() => setReviewModalOpen(true)}
              className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-xs transition"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Write a Review</span>
            </button>
          ) : (
            <Link
              to="/login"
              className="text-xs font-bold text-blue-600 hover:underline"
            >
              Sign in to leave a review
            </Link>
          )}
        </div>

        {business.reviews?.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center">
            <p className="text-sm text-slate-500">No reviews submitted yet. Be the first customer to share your experience!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {business.reviews.map((rev) => (
              <ReviewCard
                key={rev._id || rev.id}
                review={rev}
                onDelete={handleDeleteReview}
                canDelete={user && (rev.user?._id === user.id || rev.user === user.id || user.role === "admin")}
              />
            ))}
          </div>
        )}
      </section>

      {/* Review Submission Modal */}
      <ReviewModal
        isOpen={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        onSave={handleReviewSave}
        businessName={business.name}
      />
    </div>
  );
};
