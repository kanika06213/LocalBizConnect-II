import React from "react";
import { useAuth } from "../hooks/useAuth";
import { CustomerDashboard } from "./CustomerDashboard";
import { SellerDashboard } from "./SellerDashboard";
import { AdminDashboard } from "./AdminDashboard";

export const DashboardPage = () => {
  const { role } = useAuth();

  if (role === "admin") {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AdminDashboard />
      </div>
    );
  }

  if (role === "seller") {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <SellerDashboard />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <CustomerDashboard />
    </div>
  );
};
