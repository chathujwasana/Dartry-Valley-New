import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000';

// Helper function for API calls
const apiCall = async (endpoint, options = {}) => {
  try {
    const token = await AsyncStorage.getItem('token');
    
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      if (response.status === 401) {
        // Token expired or invalid
        await AsyncStorage.removeItem('token');
        throw new Error('Authentication failed');
      }
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('API call failed:', error);
    throw error;
  }
};

export const teaQualityAPI = {
  // Make prediction
  predictQuality: async (predictionData) => {
    return apiCall('/api/predict', {
      method: 'POST',
      body: JSON.stringify(predictionData),
    });
  },

  // Get prediction history
  getPredictionHistory: async () => {
    return apiCall('/api/predictions/history');
  },

  // Get user profile
  getUserProfile: async () => {
    return apiCall('/api/auth/me');
  },

  // Delete prediction
  deletePrediction: async (predictionId) => {
    return apiCall(`/api/predictions/${predictionId}`, {
      method: 'DELETE',
    });
  },

  // Login with email/password (if you have this)
  login: async (email, password) => {
    return apiCall('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  // Register new user (if you have this)
  register: async (userData) => {
    return apiCall('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }
};

export default teaQualityAPI;