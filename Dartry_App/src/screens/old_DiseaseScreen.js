import { useState } from "react";
import {
  View,
  Text,
  Button,
  Alert,
  Image,
  StyleSheet,
  ScrollView,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import api from "../src/api"; // adjust path if needed

export default function DiseaseScreen() {
  const [prediction, setPrediction] = useState(null);
  const [asset, setAsset] = useState(null); // ✅ store selected image

  const handlePredict = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (result.canceled) return;

      setAsset(result.assets[0]); // ✅ keep for preview

      const formData = new FormData();
      formData.append("image", {
        uri: result.assets[0].uri,
        name: "leaf.jpg",
        type: "image/jpeg",
      });

      const res = await api.post("/predict/disease", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setPrediction(res.data.data); // ✅ access inside "data"
    } catch (err) {
      console.error("Prediction error:", err);
      Alert.alert("Prediction Failed", "Server did not return JSON");
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Button title="Pick an image & Predict" onPress={handlePredict} />

      {/* ✅ Show preview */}
      {asset && (
        <View style={styles.previewWrap}>
          <Image source={{ uri: asset.uri }} style={styles.previewImage} />
        </View>
      )}

      {/* ✅ Show results */}
      {prediction && (
        <View style={styles.resultBox}>
          <Text style={styles.resultTitle}>🎯 Prediction Result</Text>
          <Text style={styles.resultLabel}>Disease: {prediction.label}</Text>
          <Text style={styles.resultConfidence}>
            Confidence: {(prediction.confidence * 100).toFixed(2)}%
          </Text>
          {prediction?.imageUrl && (
            <Image
              source={{ uri: prediction.imageUrl }}
              style={{ width: 300, height: 300, borderRadius: 16 }}
            />
          )}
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
  },
  previewWrap: {
    alignItems: "center",
    marginTop: 20,
  },
  previewImage: {
    width: 300,
    height: 300,
    borderRadius: 16,
    marginBottom: 16,
  },
  resultBox: {
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#f1f5f9",
    width: "90%",
    alignItems: "center",
  },
  resultTitle: { fontSize: 18, fontWeight: "700", marginBottom: 8 },
  resultLabel: { fontSize: 16, fontWeight: "bold", color: "#1e293b" },
  resultConfidence: { fontSize: 16, color: "#475569", marginTop: 4 },
});
