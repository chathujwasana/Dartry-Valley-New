// app/dashboard.js
import React, { useMemo, useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
  Alert,
  Platform,
  Animated,
  ScrollView,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy"; // ✅ use legacy for now
import { useRouter } from "expo-router"; 
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";

export default function DashboardScreen() {
  const router = useRouter();
  const { logout, API_BASE, token } = useAuth();
  const { isDarkMode, toggleTheme, colors } = useTheme();

  const [asset, setAsset] = useState(null);
  const [predicting, setPredicting] = useState(false);
  const [result, setResult] = useState(null);
  const [buttonScale] = useState(new Animated.Value(1));
  const lineAnim = useRef(new Animated.Value(0)).current;

  const hasImage = !!asset;

  useEffect(() => {
    (async () => {
      if (Platform.OS !== "web") {
        await ImagePicker.requestMediaLibraryPermissionsAsync();
        await ImagePicker.requestCameraPermissionsAsync();
      }
    })();

    Animated.timing(lineAnim, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: false,
    }).start();
  }, []);

  const animateButtonPress = () => {
    Animated.sequence([
      Animated.timing(buttonScale, { toValue: 0.95, duration: 100, useNativeDriver: true }),
      Animated.timing(buttonScale, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();
  };

  const pickImage = async () => {
    animateButtonPress();
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });
      if (!result.canceled && result.assets?.length > 0) {
        setAsset(result.assets[0]);
        setResult(null);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to pick image.");
    }
  };

  const takePhoto = async () => {
    animateButtonPress();
    try {
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });
      if (!result.canceled && result.assets?.length > 0) {
        setAsset(result.assets[0]);
        setResult(null);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to capture photo.");
    }
  };

  const fileInfo = useMemo(() => {
    if (!asset) return null;
    const uri = asset.uri;
    let name = asset.fileName || uri.split("/").pop() || `image_${Date.now()}.jpg`;
    if (!/\.(jpe?g|png|webp)$/i.test(name)) name = `${name}.jpg`;

    const type =
      asset.mimeType ||
      (name.toLowerCase().endsWith(".png")
        ? "image/png"
        : name.toLowerCase().endsWith(".webp")
        ? "image/webp"
        : "image/jpeg");

    return { uri, name, type };
  }, [asset]);

  const handlePredict = async () => {
    animateButtonPress();
    if (!fileInfo) {
      Alert.alert("Pick an image first");
      return;
    }

    try {
      setPredicting(true);
      setResult(null);

      // ✅ check file size with legacy API
      const stat = await FileSystem.getInfoAsync(fileInfo.uri);
      if (stat.size && stat.size > 8 * 1024 * 1024) {
        Alert.alert("Image too large", "Please choose an image under 8 MB.");
        setPredicting(false);
        return;
      }

      const formData = new FormData();
      formData.append("image", {
        uri: fileInfo.uri,
        name: fileInfo.name,
        type: fileInfo.type,
      });

      const res = await fetch(`${API_BASE}/api/predict/quality`, {
        method: "POST",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });

      const text = await res.text();
      console.log("Raw server response:", text);

      let json;
      try {
        json = JSON.parse(text);
      } catch (err) {
        Alert.alert("Prediction Failed", "Server did not return JSON");
        return;
      }

      if (!res.ok) {
        Alert.alert("Error", json?.error || "Prediction failed");
        return;
      }

      setResult({
        prediction: json.data?.label || json.label || "Unknown",
        confidence: json.data?.confidence ?? json.confidence ?? 0,
        qualityScore: json.data?.quality_score ?? json.quality_score ?? null,
      });
    } catch (e) {
      Alert.alert("Prediction Failed", e.message || "Could not reach API");
    } finally {
      setPredicting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  const getPredictionColor = (prediction) => {
    switch (prediction?.toLowerCase()) {
      case "best":
        return "#16a34a";
      case "below best":
        return "#ca8a04";
      case "poor":
        return "#dc2626";
      default:
        return colors.text;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push("/report")}>
          <Text style={styles.title}>🌿 Tea Leaf Quality Detection</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={toggleTheme}>
          <Text style={{ color: colors.text }}>{isDarkMode ? "🌙" : "☀️"}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleLogout}>
          <Text style={{ color: colors.text }}>🚪 Logout</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <TouchableOpacity style={[styles.actionButton, { backgroundColor: "#1ed4bc" }]} onPress={pickImage}>
          <Text style={styles.buttonText}>🖼️ Pick from Gallery</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.actionButton, { backgroundColor: "#1ed4bc" }]} onPress={takePhoto}>
          <Text style={styles.buttonText}>📷 Take Photo</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.actionButton,
            { backgroundColor: hasImage && !predicting ? "#1ed4bc" : "#9ca3af" },
          ]}
          onPress={handlePredict}
          disabled={!hasImage || predicting}
        >
          {predicting ? <ActivityIndicator color="white" /> : <Text style={styles.buttonText}>🔮 Predict</Text>}
        </TouchableOpacity>

        {asset && (
          <View style={styles.previewWrap}>
            <Image source={{ uri: asset.uri }} style={styles.previewImage} />
            {result && (
              <View style={styles.resultBox}>
                <Text style={styles.resultTitle}>🎯 Prediction Result</Text>
                <Text style={{ color: getPredictionColor(result.prediction), fontWeight: "bold", fontSize: 18 }}>
                  {result.prediction}
                </Text>
                <Text style={{ fontSize: 16 }}>{(result.confidence * 100).toFixed(1)}%</Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", padding: 16 },
  scrollContent: { padding: 20, alignItems: "center" },
  actionButton: { padding: 16, borderRadius: 12, marginVertical: 10, width: "80%", alignItems: "center" },
  buttonText: { color: "white", fontWeight: "bold", fontSize: 16 },
  previewWrap: { alignItems: "center", marginTop: 20 },
  previewImage: { width: 300, height: 300, borderRadius: 16 },
  resultBox: { marginTop: 16, padding: 16, borderRadius: 12, backgroundColor: "#f1f5f9", width: "90%", alignItems: "center", justifyContent: "center" },
  resultTitle: { fontSize: 18, fontWeight: "700", marginBottom: 8 },
});
