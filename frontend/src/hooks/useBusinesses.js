import { useState, useEffect, useCallback } from "react";
import { businessService } from "../services/api";

export const useBusinesses = (initialParams = {}) => {
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalCount, setTotalCount] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(initialParams.page || 1);
  const [category, setCategory] = useState(initialParams.category || "All");
  const [city, setCity] = useState(initialParams.city || "");
  const [search, setSearch] = useState(initialParams.search || "");
  const [sort, setSort] = useState(initialParams.sort || "newest");

  const fetchBusinesses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit: initialParams.limit || 9,
        sort
      };
      if (category && category !== "All") params.category = category;
      if (city) params.city = city;
      if (search) params.search = search;

      const data = await businessService.getAll(params);
      setBusinesses(data.businesses || []);
      setTotalCount(data.totalCount || 0);
      setPages(data.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load businesses. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [page, category, city, search, sort, initialParams.limit]);

  useEffect(() => {
    fetchBusinesses();
  }, [fetchBusinesses]);

  return {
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
    refetch: fetchBusinesses
  };
};
