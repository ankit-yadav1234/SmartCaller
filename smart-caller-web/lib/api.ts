/**
 * Centralized API configuration for SmartCaller Web Dashboard.
 * Defaults to localhost:5000 in development, customizable via NEXT_PUBLIC_BACKEND_URL.
 */
export const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000";

export const getApiUrl = (endpoint: string): string => {
  const cleanBase = BACKEND_URL.replace(/\/+$/, "");
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  return `${cleanBase}${cleanEndpoint}`;
};

