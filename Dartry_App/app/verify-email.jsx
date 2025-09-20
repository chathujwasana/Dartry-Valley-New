import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

export default function VerifyEmail() {
  const router = useRouter();
  const { email: rawEmail } = useLocalSearchParams();
  const email = Array.isArray(rawEmail) ? rawEmail[0] : (rawEmail || "");

  const [code, setCode] = useState("");

  // You can keep everything inside here, or expose helpers from AuthContext.
  async function verify() {
    if (!email || !code.trim()) {
      Alert.alert("Missing data", "Enter the 6-digit code.");
      return;
    }
    try {
      // Use the same API_BASE your AuthContext uses
      const API_BASE = process.env.EXPO_PUBLIC_API_BASE || "";
      const res = await fetch(`${API_BASE}/api/auth/verify-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: code.trim() }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        Alert.alert("Verification failed", json?.message || `Status ${res.status}`);
        return;
      }
      Alert.alert("Verified", "Email verified successfully!", [
        { text: "OK", onPress: () => router.replace("/login") },
      ]);
    } catch (e) {
      Alert.alert("Network error", "Could not reach verification endpoint.");
    }
  }

  async function resend() {
    if (!email) {
      Alert.alert("Missing email", "Open this screen from the register flow again.");
      return;
    }
    try {
      const API_BASE = process.env.EXPO_PUBLIC_API_BASE || "";
      const res = await fetch(`${API_BASE}/api/auth/resend-verification`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        Alert.alert("Couldn’t resend", json?.message || `Status ${res.status}`);
        return;
      }
      Alert.alert("Sent", json?.message || "Verification code resent.");
    } catch {
      Alert.alert("Network error", "Could not reach resend endpoint.");
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Verify your email</Text>
      <Text style={styles.subtitle}>
        We sent a 6-digit code to{" "}
        <Text style={styles.email}>{email || "(no email provided)"}</Text>
      </Text>

      <TextInput
        style={styles.input}
        value={code}
        onChangeText={setCode}
        keyboardType="number-pad"
        placeholder="Enter 6-digit code"
        maxLength={6}
      />

      <TouchableOpacity style={styles.primary} onPress={verify}>
        <Text style={styles.primaryText}>Verify</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.linkBtn} onPress={resend}>
        <Text style={styles.linkText}>Resend code</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#fff", justifyContent: "center" },
  title: { fontSize: 22, fontWeight: "700", textAlign: "center", marginBottom: 8, color: "#111827" },
  subtitle: { textAlign: "center", color: "#6b7280", marginBottom: 20 },
  email: { fontWeight: "700", color: "#111827" },
  input: {
    height: 52, borderWidth: 1, borderColor: "#d1d5db", borderRadius: 10,
    paddingHorizontal: 14, backgroundColor: "#f9fafb", letterSpacing: 4, textAlign: "center",
    marginBottom: 14, fontSize: 18, fontWeight: "600"
  },
  primary: { backgroundColor: "#2563eb", padding: 14, borderRadius: 10, alignItems: "center" },
  primaryText: { color: "white", fontWeight: "700" },
  linkBtn: { padding: 12, alignItems: "center" },
  linkText: { color: "#2563eb", fontWeight: "600" },
});
