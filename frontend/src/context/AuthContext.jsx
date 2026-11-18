import React, { createContext, useState, useEffect } from "react";
import { authService } from "../services/api";

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("localbiz_user");
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem("localbiz_token") || null);
  const [loading, setLoading] = useState(true);

  // Initialize and verify user profile on startup if token exists
  useEffect(() => {
    const verifyAuth = async () => {
      const storedToken = localStorage.getItem("localbiz_token");
      if (storedToken) {
        try {
          const profile = await authService.getProfile();
          if (profile && profile.user) {
            setUser(profile.user);
            localStorage.setItem("localbiz_user", JSON.stringify(profile.user));
          }
        } catch (error) {
          console.warn("Session expired or token invalid, logging out.");
          logout();
        }
      }
      setLoading(false);
    };

    verifyAuth();

    // Listen for cross-tab or interceptor logout events
    const handleAuthChange = () => {
      const t = localStorage.getItem("localbiz_token");
      const u = localStorage.getItem("localbiz_user");
      setToken(t);
      setUser(u ? JSON.parse(u) : null);
    };

    window.addEventListener("auth-changed", handleAuthChange);
    return () => window.removeEventListener("auth-changed", handleAuthChange);
  }, []);

  const login = async (email, password) => {
    const data = await authService.login(email, password);
    setToken(data.token);
    setUser(data.user);
    localStorage.setItem("localbiz_token", data.token);
    localStorage.setItem("localbiz_user", JSON.stringify(data.user));
    return data.user;
  };

  const register = async (userData) => {
    const data = await authService.register(userData);
    setToken(data.token);
    setUser(data.user);
    localStorage.setItem("localbiz_token", data.token);
    localStorage.setItem("localbiz_user", JSON.stringify(data.user));
    return data.user;
  };

  const logout = async () => {
    await authService.logout();
    setToken(null);
    setUser(null);
    localStorage.removeItem("localbiz_token");
    localStorage.removeItem("localbiz_user");
  };

  const updateProfile = async (formData) => {
    const data = await authService.updateProfile(formData);
    setUser(data.user);
    localStorage.setItem("localbiz_user", JSON.stringify(data.user));
    return data.user;
  };

  const value = {
    user,
    token,
    role: user?.role || null,
    isAuthenticated: !!token && !!user,
    loading,
    login,
    register,
    logout,
    updateProfile
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
