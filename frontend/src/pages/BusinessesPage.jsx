import React, { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useBusinesses } from "../hooks/useBusinesses";
import { BusinessCard } from "../components/BusinessCard";
import { CategorySection } from "../components/CategorySection";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { ErrorMessage } from "../components/ErrorMessage";
import { Pagination } from "../components/Pagination";
import { Search, MapPin, SlidersHorizontal, Store } from "lucide-react";

export const BusinessesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const urlCategory = searchParams.get("category") || "All";
  const urlSearch = searchParams.get("search") || "";
  const urlCity = searchParams.get("city") || "";

  const {
    businesses,
    loading,
    error,
    totalCount,
    page,
    pages,
    category,
    city,
    search,
    sort,
    setPage,
    setCategory,
    setCity,
    setSearch,
    setSort,
    refetch
  } = useBusinesses({
    category: urlCategory,
    search: urlSearch,
    city: urlCity,
    limit: 9
  });

  // Sync state if URL query parameters change
  useEffect(() => {
    if (urlCategory !== category) setCategory(urlCategory);
    if (urlSearch !== search) setSearch(urlSearch);
    if (urlCity !== city) setCity(urlCity);
  }, [urlCategory, urlSearch, urlCity]);

  const handleCategorySelect = (cat) => {
    setCategory(cat);
    setPage(1);
    const newParams = new URLSearchParams(searchParams);
    if (cat === "All") {
      newParams.delete("category");
    } else {
      newParams.set("category", cat);
    }
    setSearchParams(newParams);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    refetch();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
        <div className="max-w-3xl">
          <span className="text-xs uppercase font-extrabold tracking-wider text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
            Neighborhood Marketplace
          </span>
          <h1 className="text-3xl font-extrabold text-slate-900 mt-3 tracking-tight">
            Discover Verified Local Businesses
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Browse through licensed service providers, local shops, and verified neighborhood contractors.
          </p>
        </div>

        {/* Filter controls row */}
        <form onSubmit={handleSearchSubmit} className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 flex items-center space-x-2 px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-200 focus-within:border-blue-500 transition">
            <Search className="w-4 h-4 text-slate-400 flex-shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by business name or keyword..."
              className="w-full bg-transparent text-sm focus:outline-none"
            />
          </div>

          <div className="md:col-span-3 flex items-center space-x-2 px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-200 focus-within:border-blue-500 transition">
            <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0" />
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Filter by city/area..."
              className="w-full bg-transparent text-sm focus:outline-none"
            />
          </div>

          <div className="md:col-span-3 flex items-center space-x-2">
            <div className="flex-1 flex items-center space-x-1.5 px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-200">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="w-full bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="newest">Newest First</option>
                <option value="rating">Top Rated</option>
                <option value="name">Name (A-Z)</option>
              </select>
            </div>

            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-3 rounded-xl shadow-xs transition"
            >
              Filter
            </button>
          </div>
        </form>

        {/* Category Pills */}
        <div className="mt-4 pt-4 border-t border-slate-100">
          <CategorySection selectedCategory={category} onSelectCategory={handleCategorySelect} />
        </div>
      </div>

      {/* Results counter */}
      <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
        <span>
          Showing {businesses.length} of {totalCount} businesses {category !== "All" && `in ${category}`}
        </span>
        {category !== "All" && (
          <button
            onClick={() => handleCategorySelect("All")}
            className="text-blue-600 hover:underline"
          >
            Clear category filter
          </button>
        )}
      </div>

      {/* Error Message */}
      {error && <ErrorMessage message={error} onRetry={refetch} />}

      {/* Listings Grid */}
      {loading ? (
        <LoadingSpinner message="Loading businesses from MongoDB..." />
      ) : businesses.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center max-w-md mx-auto my-8">
          <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Store className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">No businesses match your search</h3>
          <p className="text-xs text-slate-500 mt-1">
            Try adjusting your search terms, changing the category, or clearing the city filter.
          </p>
          <button
            onClick={() => {
              setSearch("");
              setCity("");
              setCategory("All");
              refetch();
            }}
            className="mt-4 bg-blue-600 text-white text-xs font-semibold px-4 py-2 rounded-xl hover:bg-blue-700 transition"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {businesses.map((biz) => (
            <BusinessCard key={biz._id || biz.id} business={biz} />
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      <Pagination
        currentPage={page}
        totalPages={pages}
        onPageChange={(p) => {
          setPage(p);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    </div>
  );
};
