import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-react-native';
import { File } from "expo-file-system";

class TFLiteModel {
  constructor() {
    this.model = null;
    this.isReady = false;
  }

  async loadModel() {
    try {
      console.log('Loading TensorFlow model...');
      
      // Wait for TensorFlow to be ready
      await tf.ready();
      console.log('TensorFlow.js is ready');

      // Load TFLite model
      const modelPath = `${FileSystem.documentDirectory}models/tea_quality_model.tflite`;
      
      // Copy model from assets to accessible directory
      const assetPath = FileSystem.bundleDirectory + 'assets/models/tea_quality_model.tflite';
      await FileSystem.copyAsync({
        from: assetPath,
        to: modelPath
      });

      // For React Native, we'll use a different approach since tfjs-tflite
      // doesn't work directly with Expo. We'll use an alternative method.
      console.log('Model copied to accessible directory');

      // Alternative: Use a cloud endpoint or different approach
      this.isReady = true;
      console.log('Model setup completed');

    } catch (error) {
      console.error('Error loading model:', error);
      throw error;
    }
  }

  async predict(imageTensor) {
    if (!this.isReady) {
      throw new Error('Model not loaded. Call loadModel() first.');
    }

    try {
      // Preprocess image (adjust based on your model requirements)
      const processedImage = imageTensor
        .resizeNearestNeighbor([224, 224]) // Match your model input size
        .div(255.0) // Normalize to [0, 1]
        .expandDims(0); // Add batch dimension

      // For now, we'll use a mock prediction since direct TFLite in React Native is complex
      // In production, you'd use a proper TFLite React Native library
      const mockPrediction = await this.mockPredict(processedImage);
      
      return mockPrediction;
    } catch (error) {
      console.error('Prediction error:', error);
      throw error;
    }
  }

  // Mock prediction for testing - replace with actual TFLite inference
  async mockPredict(tensor) {
    // This simulates what your model would return
    await new Promise(resolve => setTimeout(resolve, 500)); // Simulate processing
    
    const classes = ['Best', 'Below Best', 'Poor'];
    const probabilities = [0.85, 0.10, 0.05]; // Example probabilities
    
    const results = classes.map((className, index) => ({
      class: className,
      probability: probabilities[index]
    }));

    // Sort by probability descending
    results.sort((a, b) => b.probability - a.probability);
    
    return {
      prediction: results[0].class,
      confidence: results[0].probability,
      allPredictions: results
    };
  }

  // Alternative: Use a cloud endpoint for prediction
  async predictViaAPI(imageBase64) {
    try {
      const response = await fetch('http://your-backend-url/api/predict', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ image: imageBase64 }),
      });

      return await response.json();
    } catch (error) {
      console.error('API prediction error:', error);
      throw error;
    }
  }
}

export default new TFLiteModel();