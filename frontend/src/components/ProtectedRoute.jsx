import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { LoadingSpinner } from "./LoadingSpinner";
import { ShieldAlert } from "lucide-react";

export const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, role, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner message="Checking authentication credentials..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return (
      <div className="max-w-md mx-auto my-16 p-6 bg-amber-50 border border-amber-200 rounded-2xl text-center">
        <ShieldAlert className="w-12 h-12 text-amber-600 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-amber-900">Access Restricted</h2>
        <p className="text-sm text-amber-700 mt-2">
          Your account role (<span className="font-semibold uppercase">{role}</span>) does not have permission to view this section.
        </p>
        <div className="mt-5">
          <a
            href="/"
            className="inline-block bg-amber-600 hover:bg-amber-700 text-white font-medium px-4 py-2 rounded-lg text-sm transition"
          >
            Return to Homepage
          </a>
        </div>
      </div>
    );
  }

  return children;
};
