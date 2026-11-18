import React, { useReducer, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { businessService, productService } from "../services/api";
import { BusinessModal } from "../components/BusinessModal";
import { ProductModal } from "../components/ProductModal";
import { ProductCard } from "../components/ProductCard";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { ErrorMessage } from "../components/ErrorMessage";
import {
  Store,
  Package,
  PlusCircle,
  Edit,
  Trash2,
  Star,
  MapPin,
  CheckCircle,
  ExternalLink
} from "lucide-react";

// ─────────────────────────────────────────────────────────────
// useReducer Complex State Management (Syllabus Topic 5.J)
// ─────────────────────────────────────────────────────────────

const initialState = {
  businesses: [],
  selectedBusiness: null,
  products: [],
  loading: true,
  error: null,
  notification: null,
  isBizModalOpen: false,
  editingBiz: null,
  isProdModalOpen: false,
  editingProd: null
};

function sellerReducer(state, action) {
  switch (action.type) {
    case "FETCH_START":
      return { ...state, loading: true, error: null };
    case "FETCH_SUCCESS":
      return {
        ...state,
        loading: false,
        businesses: action.payload.businesses,
        selectedBusiness: action.payload.selectedBusiness,
        products: action.payload.products
      };
    case "FETCH_ERROR":
      return { ...state, loading: false, error: action.payload };
    case "SELECT_BUSINESS":
      return {
        ...state,
        selectedBusiness: action.payload.business,
        products: action.payload.products
      };
    case "SET_PRODUCTS":
      return { ...state, products: action.payload };
    case "OPEN_BIZ_MODAL":
      return { ...state, isBizModalOpen: true, editingBiz: action.payload || null };
    case "CLOSE_BIZ_MODAL":
      return { ...state, isBizModalOpen: false, editingBiz: null };
    case "OPEN_PROD_MODAL":
      return { ...state, isProdModalOpen: true, editingProd: action.payload || null };
    case "CLOSE_PROD_MODAL":
      return { ...state, isProdModalOpen: false, editingProd: null };
    case "SET_NOTIFICATION":
      return { ...state, notification: action.payload };
    case "CLEAR_NOTIFICATION":
      return { ...state, notification: null };
    default:
      return state;
  }
}

export const SellerDashboard = () => {
  const { user } = useAuth();
  const [state, dispatch] = useReducer(sellerReducer, initialState);

  const loadSellerData = async () => {
    dispatch({ type: "FETCH_START" });
    try {
      const bizData = await businessService.getMyBusinesses();
      const myBusinesses = bizData.businesses || [];
      const activeBiz = myBusinesses[0] || null;

      let myProducts = [];
      if (activeBiz) {
        const prodData = await productService.getByBusiness(activeBiz._id || activeBiz.id);
        myProducts = prodData.products || [];
      }

      dispatch({
        type: "FETCH_SUCCESS",
        payload: {
          businesses: myBusinesses,
          selectedBusiness: activeBiz,
          products: myProducts
        }
      });
    } catch (err) {
      dispatch({
        type: "FETCH_ERROR",
        payload: err.response?.data?.message || "Failed to load seller dashboard data."
      });
    }
  };

  useEffect(() => {
    loadSellerData();
  }, []);

  const handleSelectBusiness = async (biz) => {
    try {
      const prodData = await productService.getByBusiness(biz._id || biz.id);
      dispatch({
        type: "SELECT_BUSINESS",
        payload: {
          business: biz,
          products: prodData.products || []
        }
      });
    } catch (err) {
      console.error(err);
    }
  };

  // Business Save (Create or Update)
  const handleSaveBusiness = async (bizData) => {
    if (state.editingBiz) {
      await businessService.update(state.editingBiz._id || state.editingBiz.id, bizData);
      dispatch({ type: "SET_NOTIFICATION", payload: "Business profile updated successfully!" });
    } else {
      await businessService.create(bizData);
      dispatch({ type: "SET_NOTIFICATION", payload: "New business registered successfully!" });
    }
    await loadSellerData();
  };

  // Business Delete
  const handleDeleteBusiness = async (bizId) => {
    if (window.confirm("Are you sure you want to delete this business? All associated products and reviews will also be deleted.")) {
      try {
        await businessService.delete(bizId);
        dispatch({ type: "SET_NOTIFICATION", payload: "Business deleted successfully." });
        await loadSellerData();
      } catch (err) {
        alert(err.response?.data?.message || "Failed to delete business");
      }
    }
  };

  // Product Save (Create or Update)
  const handleSaveProduct = async (prodData) => {
    if (state.editingProd) {
      await productService.update(state.editingProd._id || state.editingProd.id, prodData);
      dispatch({ type: "SET_NOTIFICATION", payload: "Item updated successfully!" });
    } else {
      await productService.create(prodData);
      dispatch({ type: "SET_NOTIFICATION", payload: "New product/service added to catalog!" });
    }

    // Refresh products for currently selected business
    if (state.selectedBusiness) {
      const prodRes = await productService.getByBusiness(state.selectedBusiness._id || state.selectedBusiness.id);
      dispatch({ type: "SET_PRODUCTS", payload: prodRes.products || [] });
    }
  };

  // Product Delete
  const handleDeleteProduct = async (prodId) => {
    if (window.confirm("Are you sure you want to delete this item?")) {
      try {
        await productService.delete(prodId);
        dispatch({ type: "SET_NOTIFICATION", payload: "Item deleted." });
        if (state.selectedBusiness) {
          const prodRes = await productService.getByBusiness(state.selectedBusiness._id || state.selectedBusiness.id);
          dispatch({ type: "SET_PRODUCTS", payload: prodRes.products || [] });
        }
      } catch (err) {
        alert(err.response?.data?.message || "Failed to delete item");
      }
    }
  };

  return (
    <div className="space-y-8">
      {/* Banner */}
      <div className="bg-gradient-to-r from-amber-600 to-orange-700 rounded-3xl p-6 sm:p-8 text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-extrabold tracking-wider bg-white/20 px-3 py-1 rounded-full">
            Seller Management Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-2 tracking-tight">
            Proprietor Hub: {user?.name}
          </h1>
          <p className="text-xs sm:text-sm text-amber-100 mt-1">
            Manage your storefront listings, catalog items, pricing, and view customer ratings.
          </p>
        </div>

        <button
          onClick={() => dispatch({ type: "OPEN_BIZ_MODAL" })}
          className="bg-white text-amber-800 hover:bg-amber-50 font-bold px-5 py-2.5 rounded-xl shadow-xs transition text-xs flex items-center space-x-1.5 flex-shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Register New Business</span>
        </button>
      </div>

      {/* Notification Toast */}
      {state.notification && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-semibold flex items-center justify-between shadow-xs">
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{state.notification}</span>
          </div>
          <button
            onClick={() => dispatch({ type: "CLEAR_NOTIFICATION" })}
            className="text-emerald-700 hover:text-emerald-900 text-xs underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {state.error && <ErrorMessage message={state.error} onRetry={loadSellerData} />}

      {state.loading ? (
        <LoadingSpinner message="Loading your storefronts and catalog..." />
      ) : (
        <div className="space-y-8">
          {/* Registered Businesses Grid */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Store className="w-5 h-5 text-amber-600" />
                <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Your Businesses ({state.businesses.length})</h2>
              </div>
            </div>

            {state.businesses.length === 0 ? (
              <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center max-w-md mx-auto">
                <Store className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-slate-800">No businesses registered yet</h3>
                <p className="text-xs text-slate-500 mt-1">Get started by creating your first business storefront profile.</p>
                <button
                  onClick={() => dispatch({ type: "OPEN_BIZ_MODAL" })}
                  className="mt-4 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition"
                >
                  Create Business Profile
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {state.businesses.map((biz) => {
                  const isSelected = state.selectedBusiness?._id === biz._id;
                  return (
                    <div
                      key={biz._id || biz.id}
                      className={`p-5 rounded-2xl border transition-all duration-200 bg-white flex flex-col justify-between ${
                        isSelected
                          ? "ring-2 ring-amber-500 border-amber-500 shadow-md"
                          : "border-slate-200 hover:border-slate-300 shadow-xs"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                            {biz.category}
                          </span>
                          <div className="flex items-center space-x-1 text-xs font-bold text-slate-700">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            <span>{biz.averageRating > 0 ? biz.averageRating.toFixed(1) : "New"}</span>
                          </div>
                        </div>

                        <h3 className="text-base font-bold text-slate-900 mt-2">{biz.name}</h3>
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{biz.description}</p>

                        <div className="flex items-center space-x-1 text-xs text-slate-400 mt-3">
                          <MapPin className="w-3.5 h-3.5" />
                          <span className="truncate">{biz.address} • {biz.city || "Downtown"}</span>
                        </div>
                      </div>

                      <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <button
                          onClick={() => handleSelectBusiness(biz)}
                          className={`font-bold px-3 py-1.5 rounded-lg transition ${
                            isSelected
                              ? "bg-amber-600 text-white"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          }`}
                        >
                          {isSelected ? "Catalog Active" : "Manage Catalog"}
                        </button>

                        <div className="flex items-center space-x-1">
                          <Link
                            to={`/businesses/${biz._id || biz.id}`}
                            className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-50"
                            title="View public page"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                          <button
                            onClick={() => dispatch({ type: "OPEN_BIZ_MODAL", payload: biz })}
                            className="p-1.5 rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                            title="Edit business"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteBusiness(biz._id || biz.id)}
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50"
                            title="Delete business"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Business Catalog Management */}
          {state.selectedBusiness && (
            <div className="bg-slate-50/70 p-6 sm:p-8 rounded-3xl border border-slate-200 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] font-extrabold uppercase text-amber-700 tracking-wider">
                    Catalog for: {state.selectedBusiness.name}
                  </span>
                  <h3 className="text-xl font-extrabold text-slate-900 mt-0.5">
                    Products & Services Listed ({state.products.length})
                  </h3>
                </div>

                <button
                  onClick={() => dispatch({ type: "OPEN_PROD_MODAL" })}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center space-x-1.5 shadow-xs transition"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Add Product / Service</span>
                </button>
              </div>

              {state.products.length === 0 ? (
                <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center">
                  <Package className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs text-slate-500">No products or services added for this business yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {state.products.map((item) => (
                    <ProductCard
                      key={item._id || item.id}
                      product={item}
                      isOwner={true}
                      onEdit={(prod) => dispatch({ type: "OPEN_PROD_MODAL", payload: prod })}
                      onDelete={handleDeleteProduct}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Business Modal (Create / Edit) */}
      <BusinessModal
        isOpen={state.isBizModalOpen}
        onClose={() => dispatch({ type: "CLOSE_BIZ_MODAL" })}
        onSave={handleSaveBusiness}
        initialData={state.editingBiz}
      />

      {/* Product Modal (Create / Edit) */}
      <ProductModal
        isOpen={state.isProdModalOpen}
        onClose={() => dispatch({ type: "CLOSE_PROD_MODAL" })}
        onSave={handleSaveProduct}
        initialData={state.editingProd}
        businesses={state.businesses}
      />
    </div>
  );
};
