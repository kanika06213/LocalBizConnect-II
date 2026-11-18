import React, { useState } from "react";
import { uploadService } from "../services/api";
import { Upload, X, Check, Image as ImageIcon } from "lucide-react";

export const ImageUpload = ({ value, onChange, label = "Upload Image" }) => {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate type
    const validTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!validTypes.includes(file.type)) {
      setError("Please select a valid image file (JPEG, PNG, WebP, GIF)");
      return;
    }

    // Validate size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError("Image size exceeds 5MB limit");
      return;
    }

    setError(null);
    setUploading(true);
    setProgress(0);

    try {
      const data = await uploadService.uploadImage(file, (progressEvent) => {
        if (progressEvent.total) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setProgress(percent);
        }
      });
      onChange(data.url);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  const handleClear = () => {
    onChange("");
    setError(null);
  };

  return (
    <div className="w-full">
      <label className="block text-sm font-semibold text-slate-700 mb-1.5">{label}</label>

      {value ? (
        <div className="relative group rounded-xl overflow-hidden border border-slate-200 bg-slate-100 max-w-sm aspect-video flex items-center justify-center">
          <img
            src={value.startsWith("http") ? value : `http://localhost:5000${value}`}
            alt="Uploaded preview"
            className="w-full h-full object-cover"
            onError={(e) => {
              // fallback if not on server yet or external url
              e.target.src = "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80";
            }}
          />
          <button
            type="button"
            onClick={handleClear}
            className="absolute top-2 right-2 p-1.5 bg-red-600 hover:bg-red-700 text-white rounded-full shadow-md transition"
            title="Remove image"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-2 left-2 bg-emerald-600 text-white text-xs px-2 py-0.5 rounded-md flex items-center space-x-1 shadow">
            <Check className="w-3 h-3" />
            <span>Uploaded</span>
          </div>
        </div>
      ) : (
        <div className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-6 text-center bg-slate-50 hover:bg-blue-50/50 transition cursor-pointer relative">
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            disabled={uploading}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
          />
          <div className="flex flex-col items-center">
            {uploading ? (
              <div className="w-full max-w-xs">
                <div className="w-8 h-8 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-2"></div>
                <p className="text-xs font-semibold text-blue-600">Uploading... {progress}%</p>
                <div className="w-full bg-slate-200 rounded-full h-1.5 mt-2 overflow-hidden">
                  <div
                    className="bg-blue-600 h-1.5 rounded-full transition-all duration-200"
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
              </div>
            ) : (
              <>
                <div className="p-3 bg-blue-100 text-blue-600 rounded-full mb-2">
                  <Upload className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-slate-700">Click to upload image</p>
                <p className="text-xs text-slate-400 mt-1">PNG, JPG, WebP up to 5MB</p>
              </>
            )}
          </div>
        </div>
      )}

      {error && <p className="text-xs text-red-600 mt-1.5">{error}</p>}
    </div>
  );
};
