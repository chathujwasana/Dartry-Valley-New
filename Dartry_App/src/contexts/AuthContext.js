import React, { createContext, useContext, useMemo, useState } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

// ---- API base selection ----
// Use EXPO_PUBLIC_API_BASE for physical devices (e.g., http://192.168.1.100:5000)
// Android emulator -> 10.0.2.2
// iOS simulator  -> localhost
const DEFAULT_BASE = Platform.select({
  ios: "http://localhost:5000",
  android: "http://192.168.8.132:5000",
  default: "http://192.168.8.132:5000", // change to your laptop LAN IP when testing on a real phone
});
const API_BASE = process.env.EXPO_PUBLIC_API_BASE || DEFAULT_BASE;

const HEALTH_PATH = "/api/health";        // <-- use your server's health route
const REGISTER_PATH = "/api/auth/register";
const url = (p) => `${API_BASE}${p}`;

const AuthContext = createContext(null);

// Extracts a friendly error message from common backend shapes (Express/Laravel)
function extractError(json, status) {
  if (json && typeof json === "object") {
    if (json.errors) {
      const firstKey = Object.keys(json.errors)[0];
      const firstMsg = Array.isArray(json.errors[firstKey])
        ? json.errors[firstKey][0]
        : json.errors[firstKey];
      if (firstMsg) return String(firstMsg);
    }
    if (json.error) return String(json.error);
    if (json.message) return String(json.message);
  }
  return `Request failed with status ${status}`;
}

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(false);

  const login = async (userToken, userData) => {
    setToken(userToken);
    setCurrentUser(userData || null);
    await AsyncStorage.setItem("token", userToken);
  };

  const logout = async () => {
    setToken(null);
    setCurrentUser(null);
    await AsyncStorage.removeItem("token");
  };

  const register = async (payload) => {
    try {
      const res = await fetch(url(REGISTER_PATH), {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => null);

      if (!res.ok) {
        return { success: false, message: extractError(json, res.status), json };
      }

      // If your API returns token/user on register, persist them
      if (json?.token) {
        await AsyncStorage.setItem("token", json.token);
        setToken(json.token);
      }
      if (json?.user) {
        setCurrentUser(json.user);
      }

      return { success: true, message: json?.message || "Registration successful", json };
    } catch (e) {
      const msg =
        String(e?.message || "").includes("Network request failed")
          ? `Cannot reach API at ${API_BASE}. Check base URL, server running, same Wi-Fi, and firewall.`
          : "Unexpected error while registering.";
      return { success: false, message: msg };
    }
  };

  const checkApi = async () => {
    try {
      const res = await fetch(url(HEALTH_PATH));
      const body = await res.json().catch(() => null);
      return { ok: res.ok, base: API_BASE, status: res.status, body };
    } catch {
      return { ok: false, base: API_BASE };
    }
  };

  const value = useMemo(
    () => ({
      currentUser,
      token,
      loading,
      isAuthenticated: !!token,
      login,
      logout,
      register,
      checkApi,
      API_BASE, // exposed for debugging
    }),
    [currentUser, token, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
