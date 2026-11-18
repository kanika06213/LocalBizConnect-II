import axios from "axios";

// Base API URL configured via environment variables
const API_URL = import.meta.env.VITE_API_URL || "/api";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json"
  }
});

// Request interceptor: Automatically attach JWT token if present in localStorage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("localbiz_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: Handle common HTTP error statuses (e.g., 401 token expired)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Optional: automatically clear expired token if unauthorized
      if (localStorage.getItem("localbiz_token")) {
        localStorage.removeItem("localbiz_token");
        localStorage.removeItem("localbiz_user");
        // Dispatch custom storage event for sync
        window.dispatchEvent(new Event("auth-changed"));
      }
    }
    return Promise.reject(error);
  }
);

// ─────────────────────────────────────────────────────────────
// Service Endpoints
// ─────────────────────────────────────────────────────────────

export const authService = {
  login: async (email, password) => {
    const res = await api.post("/users/login", { email, password });
    return res.data;
  },
  register: async (userData) => {
    const res = await api.post("/users/register", userData);
    return res.data;
  },
  logout: async () => {
    try {
      await api.post("/users/logout");
    } catch (e) {
      // Ignore
    }
    localStorage.removeItem("localbiz_token");
    localStorage.removeItem("localbiz_user");
  },
  getProfile: async () => {
    const res = await api.get("/users/profile");
    return res.data;
  },
  updateProfile: async (data) => {
    const res = await api.put("/users/profile", data);
    return res.data;
  }
};

export const businessService = {
  getAll: async (params = {}) => {
    const res = await api.get("/businesses", { params });
    return res.data;
  },
  getMyBusinesses: async () => {
    const res = await api.get("/businesses/seller/mine");
    return res.data;
  },
  getById: async (id) => {
    const res = await api.get(`/businesses/${id}`);
    return res.data;
  },
  create: async (data) => {
    const res = await api.post("/businesses", data);
    return res.data;
  },
  update: async (id, data) => {
    const res = await api.put(`/businesses/${id}`, data);
    return res.data;
  },
  delete: async (id) => {
    const res = await api.delete(`/businesses/${id}`);
    return res.data;
  }
};

export const productService = {
  getAll: async (params = {}) => {
    const res = await api.get("/products", { params });
    return res.data;
  },
  getById: async (id) => {
    const res = await api.get(`/products/${id}`);
    return res.data;
  },
  getByBusiness: async (businessId) => {
    const res = await api.get(`/businesses/${businessId}/products`);
    return res.data;
  },
  create: async (data) => {
    const res = await api.post("/products", data);
    return res.data;
  },
  update: async (id, data) => {
    const res = await api.put(`/products/${id}`, data);
    return res.data;
  },
  delete: async (id) => {
    const res = await api.delete(`/products/${id}`);
    return res.data;
  }
};

export const reviewService = {
  getByBusiness: async (businessId) => {
    const res = await api.get(`/businesses/${businessId}/reviews`);
    return res.data;
  },
  getMyReviews: async () => {
    const res = await api.get("/reviews/my/reviews");
    return res.data;
  },
  create: async (businessId, data) => {
    const res = await api.post(`/businesses/${businessId}/reviews`, data);
    return res.data;
  },
  update: async (id, data) => {
    const res = await api.put(`/reviews/${id}`, data);
    return res.data;
  },
  delete: async (id) => {
    const res = await api.delete(`/reviews/${id}`);
    return res.data;
  }
};

export const adminService = {
  getStats: async () => {
    const res = await api.get("/admin/stats");
    return res.data;
  },
  getUsers: async (params = {}) => {
    const res = await api.get("/admin/users", { params });
    return res.data;
  },
  updateUserRole: async (id, role) => {
    const res = await api.put(`/admin/users/${id}/role`, { role });
    return res.data;
  },
  deleteUser: async (id) => {
    const res = await api.delete(`/admin/users/${id}`);
    return res.data;
  },
  getBusinesses: async (params = {}) => {
    const res = await api.get("/admin/businesses", { params });
    return res.data;
  },
  deleteBusiness: async (id) => {
    const res = await api.delete(`/admin/businesses/${id}`);
    return res.data;
  }
};

export const uploadService = {
  uploadImage: async (file, onUploadProgress) => {
    const formData = new FormData();
    formData.append("image", file);
    const res = await api.post("/upload", formData, {
      headers: {
        "Content-Type": "multipart/form-data"
      },
      onUploadProgress
    });
    return res.data;
  }
};

export default api;
