import { useState } from "react";
import {
  View,
  Text,
  Alert,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import api from "../src/api";

// Disease actions and recommendations
const DISEASE_ACTIONS = {
  "Anthracnose": "Apply copper fungicide; prune and burn affected leaves.",
  "algal leaf": "Spray with Bordeaux mixture; ensure proper drainage.",
  "bird eye spot": "Use fungicide like copper oxychloride; remove infected parts.",
  "brown blight": "Apply Mancozeb spray; improve air circulation.",
  "gray light": "Spray systemic fungicides (Carbendazim); avoid waterlogging.",
  "healthy": "No action needed. Maintain good cultivation practices.",
  "red leaf spot": "Use protective fungicides (Chlorothalonil); remove infected leaves.",
  "white spot": "Apply sulfur fungicide; control humidity in plantation.",
};

export default function DiseaseScreen() {
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [localImageUri, setLocalImageUri] = useState(null);

  const handlePredict = async () => {
    try {
      // Request permission first
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert("Permission required", "Please allow access to your photos to select an image.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
      });

      if (result.canceled) return;

      // Set local image URI for preview
      setLocalImageUri(result.assets[0].uri);
      setPrediction(null); // Clear previous prediction
      setLoading(true);

      const formData = new FormData();
      formData.append("image", {
        uri: result.assets[0].uri,
        name: "leaf.jpg",
        type: "image/jpeg",
      });

      const res = await api.post("/disease", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      console.log("Disease prediction response:", res.data);

      if (res.data.success) {
        setPrediction({
          ...res.data.data,
          recommendation: DISEASE_ACTIONS[res.data.data.label] || "Consult with agricultural expert."
        });
      } else {
        Alert.alert("Prediction Failed", res.data.error || "Unknown error occurred");
      }

    } catch (err) {
      console.error("Prediction error:", err);
      if (err.response?.data?.error) {
        Alert.alert("Prediction Failed", err.response.data.error);
      } else {
        Alert.alert("Prediction Failed", "Could not connect to server. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const getConfidenceColor = (confidence) => {
    if (confidence > 0.8) return "#16a34a"; // Green for high confidence
    if (confidence > 0.6) return "#ca8a04"; // Yellow for medium confidence
    return "#dc2626"; // Red for low confidence
  };

  const getDiseaseColor = (label) => {
    if (label === "healthy") return "#16a34a"; // Green for healthy
    return "#dc2626"; // Red for diseases
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>🌿 Tea Leaf Disease Detection</Text>
      
      <TouchableOpacity 
        style={styles.uploadButton}
        onPress={handlePredict}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.uploadButtonText}>📷 Upload Leaf Image</Text>
        )}
      </TouchableOpacity>

      {/* LOCAL IMAGE PREVIEW - This is what was missing */}
      {localImageUri && (
        <View style={styles.previewSection}>
          <Text style={styles.sectionTitle}>📸 Your Selected Image</Text>
          <Image
            source={{ uri: localImageUri }}
            style={styles.previewImage}
            resizeMode="contain"
          />
        </View>
      )}

      {/* Prediction Results */}
      {prediction && (
        <View style={styles.resultSection}>
          <Text style={styles.sectionTitle}>🔍 Prediction Results</Text>
          
          <View style={styles.resultCard}>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Disease:</Text>
              <Text style={[styles.resultValue, { color: getDiseaseColor(prediction.label) }]}>
                {prediction.label}
              </Text>
            </View>

            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Confidence:</Text>
              <Text style={[styles.confidenceValue, { color: getConfidenceColor(prediction.confidence) }]}>
                {(prediction.confidence * 100).toFixed(2)}%
              </Text>
            </View>

            {/* Recommendation */}
            <View style={styles.recommendationSection}>
              <Text style={styles.recommendationTitle}>💡 Recommendation:</Text>
              <Text style={styles.recommendationText}>
                {prediction.recommendation}
              </Text>
            </View>

            {/* Server Image Preview */}
            {prediction.imageUrl && (
              <View style={styles.serverImageSection}>
                <Text style={styles.serverImageTitle}>📁 Processed Image (from server):</Text>
                <Image
                  source={{ uri: prediction.imageUrl }}
                  style={styles.serverImage}
                  resizeMode="contain"
                />
              </View>
            )}
          </View>
        </View>
      )}

      {/* Loading State */}
      {loading && (
        <View style={styles.loadingSection}>
          <ActivityIndicator size="large" color="#16a34a" />
          <Text style={styles.loadingText}>Analyzing leaf image...</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    alignItems: "center",
    justifyContent: "flex-start",
    backgroundColor: '#f8fafc',
    minHeight: '100%',
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
    color: '#1e293b',
    textAlign: 'center',
  },
  uploadButton: {
    backgroundColor: '#16a34a',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
    width: '100%',
  },
  uploadButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  previewSection: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 12,
    textAlign: 'center',
  },
  previewImage: {
    width: 300,
    height: 250,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e2e8f0',
  },
  resultSection: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 20,
  },
  resultCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 16,
    width: '100%',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    elevation: 2,
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    padding: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
  },
  resultLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  resultValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  confidenceValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  recommendationSection: {
    marginTop: 16,
    padding: 16,
    backgroundColor: '#dbeafe',
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#2563eb',
  },
  recommendationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e40af',
    marginBottom: 8,
  },
  recommendationText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  serverImageSection: {
    marginTop: 16,
    alignItems: 'center',
  },
  serverImageTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 8,
  },
  serverImage: {
    width: 250,
    height: 200,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  loadingSection: {
    marginTop: 20,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 8,
    fontSize: 14,
    color: '#64748b',
  },
});