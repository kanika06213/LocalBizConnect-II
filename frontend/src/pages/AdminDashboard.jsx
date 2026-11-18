import React, { useState, useEffect } from "react";
import { adminService } from "../services/api";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { ErrorMessage } from "../components/ErrorMessage";
import {
  Shield,
  Users,
  Store,
  Package,
  MessageSquare,
  TrendingUp,
  Trash2,
  UserCheck,
  CheckCircle,
  Building
} from "lucide-react";

export const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState("stats");
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notification, setNotification] = useState(null);

  const fetchAdminData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, usersRes, bizRes] = await Promise.all([
        adminService.getStats(),
        adminService.getUsers({ limit: 50 }),
        adminService.getBusinesses({ limit: 50 })
      ]);
      setStats(statsRes.stats || {});
      setUsers(usersRes.users || []);
      setBusinesses(bizRes.businesses || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load administrative platform data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    try {
      await adminService.updateUserRole(userId, newRole);
      setUsers(users.map((u) => (u._id === userId ? { ...u, role: newRole } : u)));
      setNotification(`User role updated to ${newRole}`);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update role");
    }
  };

  const handleDeleteUser = async (userId) => {
    if (window.confirm("Are you sure you want to delete this user?")) {
      try {
        await adminService.deleteUser(userId);
        setUsers(users.filter((u) => u._id !== userId));
        setNotification("User deleted successfully.");
      } catch (err) {
        alert(err.response?.data?.message || "Failed to delete user");
      }
    }
  };

  const handleDeleteBusiness = async (bizId) => {
    if (window.confirm("Are you sure you want to delete this business? All associated products and reviews will be removed.")) {
      try {
        await adminService.deleteBusiness(bizId);
        setBusinesses(businesses.filter((b) => (b._id || b.id) !== bizId));
        setNotification("Business deleted successfully.");
      } catch (err) {
        alert(err.response?.data?.message || "Failed to delete business");
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner message="Aggregating MongoDB statistics and users..." />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Banner */}
      <div className="bg-gradient-to-r from-purple-700 to-indigo-800 rounded-3xl p-6 sm:p-8 text-white shadow-md flex items-center justify-between">
        <div>
          <span className="text-xs uppercase font-extrabold tracking-wider bg-white/20 px-3 py-1 rounded-full">
            Admin Console
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-2 tracking-tight">
            Platform Operations & Management
          </h1>
          <p className="text-xs sm:text-sm text-purple-200 mt-1">
            Global aggregation metrics, user privilege management, and business catalog moderation.
          </p>
        </div>
        <div className="p-3 bg-white/10 rounded-2xl hidden sm:block">
          <Shield className="w-8 h-8 text-white" />
        </div>
      </div>

      {notification && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{notification}</span>
          </div>
          <button onClick={() => setNotification(null)} className="underline">Dismiss</button>
        </div>
      )}

      {error && <ErrorMessage message={error} onRetry={fetchAdminData} />}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 space-x-4">
        <button
          onClick={() => setActiveTab("stats")}
          className={`pb-3 text-sm font-bold border-b-2 transition ${
            activeTab === "stats"
              ? "border-purple-600 text-purple-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Platform Metrics & Aggregation
        </button>
        <button
          onClick={() => setActiveTab("users")}
          className={`pb-3 text-sm font-bold border-b-2 transition ${
            activeTab === "users"
              ? "border-purple-600 text-purple-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          User Accounts ({users.length})
        </button>
        <button
          onClick={() => setActiveTab("businesses")}
          className={`pb-3 text-sm font-bold border-b-2 transition ${
            activeTab === "businesses"
              ? "border-purple-600 text-purple-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Businesses Directory ({businesses.length})
        </button>
      </div>

      {/* Tab 1: Stats */}
      {activeTab === "stats" && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold block">Total Users</span>
              <span className="text-2xl font-extrabold text-slate-900 mt-1 block">{stats.totalUsers || 0}</span>
              <span className="text-[10px] text-slate-400">All Registered</span>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold block">Customers</span>
              <span className="text-2xl font-extrabold text-blue-600 mt-1 block">{stats.totalCustomers || 0}</span>
              <span className="text-[10px] text-slate-400">Consumers</span>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold block">Sellers</span>
              <span className="text-2xl font-extrabold text-amber-600 mt-1 block">{stats.totalSellers || 0}</span>
              <span className="text-[10px] text-slate-400">Merchants</span>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold block">Businesses</span>
              <span className="text-2xl font-extrabold text-emerald-600 mt-1 block">{stats.totalBusinesses || 0}</span>
              <span className="text-[10px] text-slate-400">Profiles</span>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold block">Products</span>
              <span className="text-2xl font-extrabold text-purple-600 mt-1 block">{stats.totalProducts || 0}</span>
              <span className="text-[10px] text-slate-400">Catalog items</span>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-semibold block">Reviews</span>
              <span className="text-2xl font-extrabold text-rose-600 mt-1 block">{stats.totalReviews || 0}</span>
              <span className="text-[10px] text-slate-400">Feedback posts</span>
            </div>
          </div>

          {/* Category Aggregation Pipeline Breakdown */}
          {stats.categoryStats && stats.categoryStats.length > 0 && (
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <TrendingUp className="w-4 h-4 text-purple-600" />
                <span>Businesses Count by Category (MongoDB Aggregation Pipeline)</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                {stats.categoryStats.map((cat) => (
                  <div key={cat._id} className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-center">
                    <span className="text-xs font-bold text-slate-700 block">{cat._id}</span>
                    <span className="text-lg font-extrabold text-purple-700 mt-0.5 block">{cat.count} listings</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Users Management */}
      {activeTab === "users" && (
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">User</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Phone / Address</th>
                  <th className="py-3.5 px-4">Joined</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      <div>{u.name}</div>
                      <div className="text-[11px] text-slate-400 font-normal">{u.email}</div>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u._id, e.target.value)}
                        className={`text-xs font-bold uppercase px-2.5 py-1 rounded-full border cursor-pointer ${
                          u.role === "admin"
                            ? "bg-purple-50 text-purple-700 border-purple-200"
                            : u.role === "seller"
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : "bg-blue-50 text-blue-700 border-blue-200"
                        }`}
                      >
                        <option value="customer">Customer</option>
                        <option value="seller">Seller</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      <div>{u.phone || "—"}</div>
                      <div className="text-[11px] text-slate-400">{u.address || "—"}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-400">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleDeleteUser(u._id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                        title="Delete user"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Businesses Directory Management */}
      {activeTab === "businesses" && (
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">Business</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 px-4">Owner</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {businesses.map((b) => (
                  <tr key={b._id || b.id} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      <div>{b.name}</div>
                      <div className="text-[11px] text-slate-400 font-normal truncate max-w-xs">{b.description}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[11px]">
                        {b.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {b.city || "Downtown"}
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-medium">
                      {b.owner?.name || "Seller"}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleDeleteBusiness(b._id || b.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                        title="Delete business"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
