// D:\Dartry_App\src\api.js
import axios from "axios";
import * as SecureStore from "expo-secure-store";


const BASE = "http://192.168.8.132:5000";

const api = axios.create({ baseURL: `${BASE}/api`, timeout: 10000 });

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
