import { getToken } from './api';

// Configuration - UPDATE THIS WITH YOUR BACKEND URL
const API_BASE_URL = 'http://localhost:5000/api'; // For development
// const API_BASE_URL = 'https://your-app.herokuapp.com/api'; // For production

class PredictionService {
  constructor() {
    this.isReady = true; // Cloud API is always ready
  }

  async loadModel() {
    console.log('✅ Cloud prediction service initialized');
    this.isReady = true;
    return true;
  }

  async predict(imageBase64) {
    if (!this.isReady) {
      throw new Error('Prediction service not ready');
    }

    try {
      console.log('📤 Sending image to cloud for prediction...');
      
      const token = await getToken();
      
      const response = await fetch(`${API_BASE_URL}/predict`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: JSON.stringify({ 
          image: imageBase64,
          timestamp: new Date().toISOString()
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Server error: ${response.status} - ${errorText}`);
      }

      const result = await response.json();
      console.log('✅ Prediction received:', result);
      
      return result;
      
    } catch (error) {
      console.error('❌ Cloud prediction error:', error);
      
      // Fallback to mock data for demo purposes
      return this.getMockPrediction();
    }
  }

  // Mock prediction for demo/fallback (remove in production)
  getMockPrediction() {
    const classes = ['Best', 'Below Best', 'Poor'];
    const probabilities = [
      Math.random() * 0.7 + 0.2,  // 20-90%
      Math.random() * 0.4,        // 0-40%
      Math.random() * 0.3         // 0-30%
    ];
    
    // Normalize to sum to 1
    const sum = probabilities.reduce((a, b) => a + b, 0);
    const normalized = probabilities.map(p => p / sum);
    
    const results = classes.map((className, index) => ({
      class: className,
      probability: normalized[index]
    }));

    results.sort((a, b) => b.probability - a.probability);
    
    return {
      prediction: results[0].class,
      confidence: results[0].probability,
      allPredictions: results,
      isMock: true, // Flag to indicate mock data
      message: 'Using demo data (server unavailable)'
    };
  }
}

// Create a single instance
export default new PredictionService();