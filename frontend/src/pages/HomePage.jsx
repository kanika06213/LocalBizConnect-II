import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { SearchBar } from "../components/SearchBar";
import { BusinessCard } from "../components/BusinessCard";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { useBusinesses } from "../hooks/useBusinesses";
import {
  Sparkles,
  ShieldCheck,
  Zap,
  Users,
  Store,
  ArrowRight,
  CheckCircle2
} from "lucide-react";

export const HomePage = () => {
  const navigate = useNavigate();
  const { businesses, loading } = useBusinesses({ limit: 6, sort: "rating" });

  const handleHeroSearch = ({ search, category, city }) => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (category && category !== "All") params.set("category", category);
    if (city) params.set("city", city);
    navigate(`/businesses?${params.toString()}`);
  };

  const categories = [
    { name: "Food", label: "Food & Dining", icon: "🍔", count: "Bakeries, Cafes & Diners", color: "from-orange-500/10 to-amber-500/10 border-orange-200" },
    { name: "Medicine", label: "Medicine & Health", icon: "💊", count: "Pharmacies & Clinics", color: "from-emerald-500/10 to-teal-500/10 border-emerald-200" },
    { name: "Carpenter", label: "Carpentry & Woodwork", icon: "🪚", count: "Repairs & Interiors", color: "from-amber-500/10 to-yellow-500/10 border-amber-200" },
    { name: "Plumber", label: "Plumbing & Piping", icon: "🔧", count: "Drainage & Fittings", color: "from-cyan-500/10 to-blue-500/10 border-cyan-200" },
    { name: "Electrician", label: "Electrical & AC", icon: "⚡", count: "Wiring & Appliances", color: "from-yellow-500/10 to-amber-500/10 border-yellow-200" },
    { name: "Grocery", label: "Grocery & Mart", icon: "🛒", count: "Fresh Provisions", color: "from-lime-500/10 to-emerald-500/10 border-lime-200" }
  ];

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative pt-12 pb-20 overflow-hidden bg-gradient-to-b from-blue-50/80 via-white to-slate-50 border-b border-slate-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-blue-100/80 text-blue-800 text-xs font-bold mb-6 shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>Hyperlocal Community Business Directory</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight max-w-4xl mx-auto">
            Your Local Needs. <br />
            <span className="gradient-text">One Simple Connection.</span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Discover and connect with trusted neighborhood businesses, certified plumbers, expert carpenters, reliable electricians, fresh grocery stores, and local food spots.
          </p>

          {/* Quick Search */}
          <div className="mt-10">
            <SearchBar onSearch={handleHeroSearch} />
          </div>

          {/* Quick Stats */}
          <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="block text-2xl font-extrabold text-blue-600">6+</span>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Core Categories</span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="block text-2xl font-extrabold text-emerald-600">100%</span>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Verified Sellers</span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="block text-2xl font-extrabold text-purple-600">MongoDB</span>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Atlas & Local DB</span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="block text-2xl font-extrabold text-amber-600">Real-time</span>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Reviews & Ratings</span>
            </div>
          </div>
        </div>
      </section>

      {/* Explore by Category */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Browse by Category</h2>
            <p className="text-sm text-slate-500 mt-1">Direct access to verified service providers in your neighborhood</p>
          </div>
          <Link
            to="/businesses"
            className="text-sm font-bold text-blue-600 hover:text-blue-700 flex items-center space-x-1"
          >
            <span>View All</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((cat) => (
            <Link
              key={cat.name}
              to={`/businesses?category=${cat.name}`}
              className={`p-6 rounded-3xl border bg-gradient-to-br ${cat.color} hover:shadow-md transition-all duration-200 group flex items-start space-x-4`}
            >
              <span className="text-4xl p-3 bg-white rounded-2xl shadow-xs group-hover:scale-110 transition duration-200">
                {cat.icon}
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition">
                  {cat.label}
                </h3>
                <p className="text-xs text-slate-500 mt-1">{cat.count}</p>
                <span className="inline-flex items-center space-x-1 text-xs font-bold text-blue-600 mt-3 group-hover:translate-x-1 transition duration-150">
                  <span>Explore listings</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Top Rated Local Businesses */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Top Rated Businesses</h2>
            <p className="text-sm text-slate-500 mt-1">Recommended by customer reviews and verified track records</p>
          </div>
          <Link
            to="/businesses"
            className="text-sm font-bold text-blue-600 hover:text-blue-700 flex items-center space-x-1"
          >
            <span>See all {businesses.length > 0 ? "businesses" : ""}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner message="Fetching top rated businesses..." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {businesses.map((biz) => (
              <BusinessCard key={biz._id || biz.id} business={biz} />
            ))}
          </div>
        )}
      </section>

      {/* Why LocalBizConnect Section */}
      <section className="bg-slate-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-extrabold tracking-tight">Why Choose LocalBizConnect?</h2>
            <p className="text-sm text-slate-400 mt-2">
              Empowering local entrepreneurs while giving residents seamless direct access to essential services.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-slate-800/60 border border-slate-700/60 p-6 rounded-2xl">
              <div className="w-12 h-12 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center mb-4">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold">Fast & Direct Connection</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                No middleman commissions. Call plumbers, electricians, grocery shops, and pharmacies directly with verified phone numbers.
              </p>
            </div>

            <div className="bg-slate-800/60 border border-slate-700/60 p-6 rounded-2xl">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold">Genuine Customer Reviews</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Transparent feedback powered by MongoDB aggregation pipelines. Read authentic ratings from your immediate community.
              </p>
            </div>

            <div className="bg-slate-800/60 border border-slate-700/60 p-6 rounded-2xl">
              <div className="w-12 h-12 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center mb-4">
                <Store className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold">Comprehensive Seller Portal</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Dedicated seller dashboard to manage multiple store profiles, list products/services with image uploads, and track ratings.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Call to action */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-3xl p-8 sm:p-12 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Are you a local business owner?</h2>
            <p className="text-blue-100 text-sm mt-2">
              Join LocalBizConnect today. Register your business profile, list your products, and reach thousands of neighborhood customers.
            </p>
          </div>
          <div className="flex items-center space-x-3 flex-shrink-0">
            <Link
              to="/register"
              className="bg-white text-blue-600 hover:bg-blue-50 font-bold px-6 py-3 rounded-xl shadow-md transition text-sm"
            >
              Register Your Business
            </Link>
            <Link
              to="/login"
              className="border border-white/40 hover:bg-white/10 font-bold px-5 py-3 rounded-xl transition text-sm"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
