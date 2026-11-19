import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

// Otomatis menyisipkan token JWT jika user sudah login
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("kopiria_token");
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("kopiria_token");
      localStorage.removeItem("kopiria_user");
      window.dispatchEvent(new Event("kopiria:unauthorized"));
    }
    return Promise.reject(error);
  }
);