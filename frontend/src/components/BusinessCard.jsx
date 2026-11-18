import React from "react";
import { Link } from "react-router-dom";
import { Star, MapPin, Phone, ArrowRight } from "lucide-react";

// Category badge colors and emoji map
const categoryStyles = {
  Food: { bg: "bg-orange-50 text-orange-700 border-orange-200", icon: "🍔" },
  Medicine: { bg: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: "💊" },
  Carpenter: { bg: "bg-amber-50 text-amber-700 border-amber-200", icon: "🪚" },
  Plumber: { bg: "bg-cyan-50 text-cyan-700 border-cyan-200", icon: "🔧" },
  Electrician: { bg: "bg-yellow-50 text-yellow-800 border-yellow-200", icon: "⚡" },
  Grocery: { bg: "bg-lime-50 text-lime-800 border-lime-200", icon: "🛒" },
  default: { bg: "bg-slate-50 text-slate-700 border-slate-200", icon: "🏢" }
};

export const BusinessCard = ({ business }) => {
  if (!business) return null;

  const style = categoryStyles[business.category] || categoryStyles.default;
  const rating = business.averageRating || 0;
  const reviewCount = business.reviewCount || 0;

  // Format image URL
  const imageUrl = business.image
    ? business.image.startsWith("http")
      ? business.image
      : `http://localhost:5000${business.image}`
    : "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80";

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 flex flex-col group">
      {/* Top Banner / Image */}
      <div className="relative aspect-video w-full bg-slate-100 overflow-hidden">
        <img
          src={imageUrl}
          alt={business.name}
          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
          onError={(e) => {
            e.target.src = "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80";
          }}
        />
        <div className="absolute top-3 left-3">
          <span className={`inline-flex items-center space-x-1 text-xs font-semibold px-2.5 py-1 rounded-full border shadow-sm ${style.bg}`}>
            <span>{style.icon}</span>
            <span>{business.category}</span>
          </span>
        </div>

        {/* Rating pill */}
        <div className="absolute top-3 right-3 bg-white/90 backdrop-blur px-2 py-0.5 rounded-full flex items-center space-x-1 text-xs font-bold text-slate-800 shadow-sm">
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
          <span>{rating > 0 ? rating.toFixed(1) : "New"}</span>
          {reviewCount > 0 && <span className="text-slate-400 font-normal">({reviewCount})</span>}
        </div>
      </div>

      {/* Body Content */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition line-clamp-1">
            <Link to={`/businesses/${business._id || business.id}`}>{business.name}</Link>
          </h3>
          <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
            {business.description}
          </p>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600">
          <div className="flex items-center space-x-1.5 truncate">
            <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <span className="truncate">{business.address} {business.city ? `• ${business.city}` : ""}</span>
          </div>
          {business.phone && (
            <div className="flex items-center space-x-1.5">
              <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
              <span>{business.phone}</span>
            </div>
          )}
        </div>

        {/* Action button */}
        <div className="mt-4 pt-2">
          <Link
            to={`/businesses/${business._id || business.id}`}
            className="w-full flex items-center justify-center space-x-1 py-2 px-3 bg-slate-50 hover:bg-blue-600 hover:text-white border border-slate-200 hover:border-transparent rounded-xl text-xs font-semibold text-slate-700 transition duration-150"
          >
            <span>View Services & Reviews</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};
