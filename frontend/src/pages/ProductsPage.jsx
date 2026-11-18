import React from "react";
import { useProducts } from "../hooks/useProducts";
import { ProductCard } from "../components/ProductCard";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { ErrorMessage } from "../components/ErrorMessage";
import { Pagination } from "../components/Pagination";
import { Search, SlidersHorizontal, Package } from "lucide-react";

export const ProductsPage = () => {
  const {
    products,
    loading,
    error,
    totalCount,
    page,
    pages,
    category,
    type,
    search,
    sort,
    setPage,
    setCategory,
    setType,
    setSearch,
    setSort,
    refetch
  } = useProducts({ limit: 12 });

  const categories = ["All", "Food", "Medicine", "Carpenter", "Plumber", "Electrician", "Grocery"];

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    refetch();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
        <div className="max-w-3xl">
          <span className="text-xs uppercase font-extrabold tracking-wider text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
            Product & Service Catalog
          </span>
          <h1 className="text-3xl font-extrabold text-slate-900 mt-3 tracking-tight">
            Explore Neighborhood Offerings
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Compare prices, check available services, and discover daily supplies from local merchants.
          </p>
        </div>

        {/* Filter Bar */}
        <form onSubmit={handleSearchSubmit} className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 flex items-center space-x-2 px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-200 focus-within:border-blue-500">
            <Search className="w-4 h-4 text-slate-400 flex-shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search items, pizza, faucet repair, AC service..."
              className="w-full bg-transparent text-sm focus:outline-none"
            />
          </div>

          <div className="md:col-span-3 flex items-center space-x-2 px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-200">
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="w-full bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === "All" ? "All Categories" : c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex items-center space-x-2 px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-200">
            <select
              value={type}
              onChange={(e) => {
                setType(e.target.value);
                setPage(1);
              }}
              className="w-full bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="all">All Types</option>
              <option value="product">Products Only</option>
              <option value="service">Services Only</option>
            </select>
          </div>

          <div className="md:col-span-2 flex items-center space-x-1.5">
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="newest">Newest</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>
          </div>
        </form>
      </div>

      <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
        <span>Showing {products.length} of {totalCount} items</span>
      </div>

      {error && <ErrorMessage message={error} onRetry={refetch} />}

      {loading ? (
        <LoadingSpinner message="Fetching catalog from MongoDB..." />
      ) : products.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center max-w-md mx-auto my-8">
          <Package className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No products or services found</h3>
          <p className="text-xs text-slate-500 mt-1">Try resetting your filters or searching for another term.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {products.map((item) => (
            <ProductCard key={item._id || item.id} product={item} />
          ))}
        </div>
      )}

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
