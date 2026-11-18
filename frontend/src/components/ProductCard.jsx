import React from "react";
import { Tag, Edit, Trash2, Store } from "lucide-react";

export const ProductCard = ({ product, onEdit, onDelete, isOwner }) => {
  if (!product) return null;

  const imageUrl = product.image
    ? product.image.startsWith("http")
      ? product.image
      : `http://localhost:5000${product.image}`
    : "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80";

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col group">
      <div className="relative aspect-video bg-slate-100 overflow-hidden">
        <img
          src={imageUrl}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
          onError={(e) => {
            e.target.src = "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80";
          }}
        />
        <div className="absolute top-3 left-3">
          <span
            className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border shadow-sm ${
              product.type === "service"
                ? "bg-purple-50 text-purple-700 border-purple-200"
                : "bg-blue-50 text-blue-700 border-blue-200"
            }`}
          >
            {product.type || "product"}
          </span>
        </div>

        <div className="absolute bottom-2 right-2 bg-slate-900/80 backdrop-blur text-white text-xs font-bold px-2.5 py-1 rounded-lg shadow">
          ₹{product.price}
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">{product.category}</span>
            {product.business?.name && (
              <span className="text-[11px] text-blue-600 font-medium truncate max-w-[120px]">
                {product.business.name}
              </span>
            )}
          </div>
          <h4 className="text-base font-bold text-slate-900 mt-1 line-clamp-1">{product.name}</h4>
          <p className="text-xs text-slate-500 mt-1 line-clamp-2">{product.description}</p>
        </div>

        {isOwner && (
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
            {onEdit && (
              <button
                onClick={() => onEdit(product)}
                className="p-1.5 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition"
                title="Edit item"
              >
                <Edit className="w-4 h-4" />
              </button>
            )}
            {onDelete && (
              <button
                onClick={() => onDelete(product._id || product.id)}
                className="p-1.5 rounded-lg text-slate-600 hover:text-red-600 hover:bg-red-50 transition"
                title="Delete item"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
