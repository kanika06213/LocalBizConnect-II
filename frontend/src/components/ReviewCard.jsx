import React from "react";
import { Star, Trash2, User } from "lucide-react";

export const ReviewCard = ({ review, onDelete, canDelete }) => {
  if (!review) return null;

  const authorName = review.user?.name || "Verified Customer";
  const dateFormatted = review.createdAt
    ? new Date(review.createdAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric"
      })
    : "Recently";

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs uppercase">
            {authorName.charAt(0)}
          </div>
          <div>
            <h5 className="text-sm font-bold text-slate-900 leading-none">{authorName}</h5>
            <span className="text-[11px] text-slate-400">{dateFormatted}</span>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Rating stars */}
          <div className="flex items-center space-x-0.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-3.5 h-3.5 ${
                  star <= review.rating ? "fill-amber-400 text-amber-400" : "fill-slate-100 text-slate-200"
                }`}
              />
            ))}
          </div>

          {canDelete && onDelete && (
            <button
              onClick={() => onDelete(review._id || review.id)}
              className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
              title="Delete review"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed italic">
        "{review.comment}"
      </p>

      {review.business?.name && (
        <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-400">
          Reviewed <span className="font-semibold text-slate-600">{review.business.name}</span>
        </div>
      )}
    </div>
  );
};
