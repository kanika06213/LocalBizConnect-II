import { useState, useEffect, useCallback } from "react";
import { productService } from "../services/api";

export const useProducts = (initialParams = {}) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalCount, setTotalCount] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(initialParams.page || 1);
  const [category, setCategory] = useState(initialParams.category || "All");
  const [type, setType] = useState(initialParams.type || "all");
  const [search, setSearch] = useState(initialParams.search || "");
  const [sort, setSort] = useState(initialParams.sort || "newest");

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit: initialParams.limit || 12,
        sort
      };
      if (category && category !== "All") params.category = category;
      if (type && type !== "all") params.type = type;
      if (search) params.search = search;
      if (initialParams.businessId) params.businessId = initialParams.businessId;

      const data = await productService.getAll(params);
      setProducts(data.products || []);
      setTotalCount(data.totalCount || 0);
      setPages(data.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load products. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [page, category, type, search, sort, initialParams.businessId, initialParams.limit]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  return {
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
    refetch: fetchProducts
  };
};
