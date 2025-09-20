// app/_layout.js
import { Tabs } from "expo-router";
import { ThemeProvider } from "../src/contexts/ThemeContext";
import { AuthProvider } from "../src/contexts/AuthContext";
import { Ionicons } from "@expo/vector-icons";


// ✅ Main Layout with bottom Tabs
export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Tabs
          screenOptions={{
            headerShown: true,
            headerStyle: { backgroundColor: "#1ed4bc" },
            headerTintColor: "#fff",
            tabBarActiveTintColor: "#1ed4bc",
            tabBarInactiveTintColor: "gray",
          }}
        >
          {/* Dashboard Tab */}
          <Tabs.Screen
            name="dashboard"
            options={{
              title: "Dashboard",
              tabBarIcon: ({ color, size }) => (
                <Ionicons name="home" size={size} color={color} />
              ),
            }}
          />

          {/* Report Tab */}
          <Tabs.Screen
            name="report"
            options={{
              title: "Report",
              tabBarIcon: ({ color, size }) => (
                <Ionicons name="document-text" size={size} color={color} />
              ),
            }}
          />

          {/* (Optional) Add Disease Tab later */}
          <Tabs.Screen
            name="disease"
            options={{
              title: "Disease",
              tabBarIcon: ({ color, size }) => (
                <Ionicons name="medkit" size={size} color={color} />
              ),
            }}
          />
        </Tabs>
      </AuthProvider>
    </ThemeProvider>
  );
}
