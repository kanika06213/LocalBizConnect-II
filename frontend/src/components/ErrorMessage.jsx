import React from "react";
import { AlertCircle } from "lucide-react";

export const ErrorMessage = ({ message, onRetry }) => {
  if (!message) return null;

  return (
    <div className="bg-red-50 border border-red-200 rounded-xl p-4 my-4 flex items-start space-x-3 text-red-800">
      <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
      <div className="flex-1">
        <h4 className="font-semibold text-sm">Error</h4>
        <p className="text-sm mt-0.5">{message}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="mt-2 text-xs font-semibold bg-red-100 hover:bg-red-200 text-red-800 px-3 py-1 rounded-md transition"
          >
            Try Again
          </button>
        )}
      </div>
    </div>
  );
};
