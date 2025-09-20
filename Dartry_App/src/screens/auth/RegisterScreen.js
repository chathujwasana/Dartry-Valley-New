import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../contexts/AuthContext";

const RegisterScreen = () => {
  const router = useRouter();
  const { register, checkApi } = useAuth();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    contact_number: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleRegister = async () => {
    const { name, email, contact_number, password, confirmPassword } = formData;

    // Basic validations
    if (!name || !email || !password || !confirmPassword) {
      Alert.alert("Error", "Please fill in all required fields");
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert("Error", "Passwords do not match");
      return;
    }
    if (password.length < 6) {
      Alert.alert("Error", "Password must be at least 6 characters long");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Alert.alert("Error", "Please enter a valid email address");
      return;
    }

    // Health check (helps catch wrong base URL/firewall before POST)
    const health = await checkApi();
    if (!health.ok) {
      Alert.alert(
        "API not reachable",
        `Tried: ${health.base}/healthz\nStatus: ${
          health.status ?? "no response"
        }`
      );
      return;
    }

    const payload = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      contact_number: contact_number.trim(),
      password: password,
    };

    setLoading(true);
    try {
      const result = await register(payload);

      if (result.success) {
        Alert.alert("Success", result.message);
        router.push(`/verify-email?email=${encodeURIComponent(payload.email)}`);
      } else {
        Alert.alert("Registration Failed", result.message);
      }
    } catch (error) {
      console.error("Registration error:", error);
      Alert.alert("Registration Failed", "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Create Account</Text>
      <Text style={styles.subtitle}>Join Dartry Valley Tea community</Text>

      <TextInput
        style={styles.input}
        placeholder="Full Name *"
        value={formData.name}
        onChangeText={(text) => handleInputChange("name", text)}
        editable={!loading}
      />

      <TextInput
        style={styles.input}
        placeholder="Email Address *"
        value={formData.email}
        onChangeText={(text) => handleInputChange("email", text)}
        keyboardType="email-address"
        autoCapitalize="none"
        editable={!loading}
      />

      <TextInput
        style={styles.input}
        placeholder="Contact Number (Optional)"
        value={formData.contact_number}
        onChangeText={(text) => handleInputChange("contact_number", text)}
        keyboardType="phone-pad"
        editable={!loading}
      />

      <TextInput
        style={styles.input}
        placeholder="Password *"
        value={formData.password}
        onChangeText={(text) => handleInputChange("password", text)}
        secureTextEntry
        editable={!loading}
      />

      <TextInput
        style={styles.input}
        placeholder="Confirm Password *"
        value={formData.confirmPassword}
        onChangeText={(text) => handleInputChange("confirmPassword", text)}
        secureTextEntry
        editable={!loading}
      />

      <TouchableOpacity
        style={[styles.registerButton, loading && styles.disabledButton]}
        onPress={handleRegister}
        disabled={loading}
      >
        <Text style={styles.registerButtonText}>
          {loading ? "Creating Account..." : "Create Account"}
        </Text>
      </TouchableOpacity>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Already have an account? </Text>
        <TouchableOpacity
          onPress={() => router.push("/login")}
          disabled={loading}
        >
          <Text style={styles.footerLink}>Sign in</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, backgroundColor: "#ffffff" },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 10,
    color: "#1f2937",
    marginTop: 20,
  },
  subtitle: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 30,
    color: "#6b7280",
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 8,
    paddingHorizontal: 15,
    marginBottom: 15,
    backgroundColor: "#f9fafb",
  },
  registerButton: {
    backgroundColor: "#1ed4bcff",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginVertical: 20,
  },
  disabledButton: { backgroundColor: "#9ca3af" },
  registerButtonText: { color: "#ffffff", fontWeight: "600", fontSize: 20 },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 20,
    marginBottom: 40,
  },
  footerText: { color: "#6b7280" },
  footerLink: { color: "#1ed4bcff", fontWeight: "1600" },
});

export default RegisterScreen;
