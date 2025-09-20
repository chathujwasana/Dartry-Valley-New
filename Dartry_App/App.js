import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createDrawerNavigator } from "@react-navigation/drawer";
import { ThemeProvider, useTheme } from "./contexts/ThemeContext";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { View, ActivityIndicator } from "react-native";

// Screens
import DashboardScreen from "./screens/DashboardScreen";
import ReportScreen from "./src/screens/ReportScreen"; 
import WelcomeScreen from "./screens/WelcomeScreen";
import ForgotPasswordScreen from "./screens/ForgotPasswordScreen";
import LoginScreen from "./screens/LoginScreen";
import RegisterScreen from "./screens/RegisterScreen";

// Create navigators
const Stack = createNativeStackNavigator();
const Drawer = createDrawerNavigator();

// Loading screen component
function LoadingScreen() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color="#1ed4bc" />
    </View>
  );
}

// Drawer menu (Sidebar) - Only accessible after login
function DrawerNavigator() {
  const { theme } = useTheme();

  return (
    <Drawer.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.primary },
        headerTintColor: "#fff",
        drawerStyle: { backgroundColor: theme.colors.background },
        drawerActiveTintColor: theme.colors.primary,
        drawerInactiveTintColor: theme.colors.text,
      }}
    >
      <Drawer.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ title: "Tea Quality Prediction" }}
      />
      <Drawer.Screen
        name="Report"
        component={ReportScreen}
        options={{ title: "Reports" }}
      />
    </Drawer.Navigator>
  );
}

// Main App Navigator
function AppNavigator() {
  const { token, isLoading } = useAuth();

  // Show loading screen while checking auth state
 // Sync React Navigation with Expo Router
  useEffect(() => {
    if (isLoading) return;
    
    if (token) {
      router.replace('/dashboard');
    } else {
      router.replace('/welcome');
    }
  }, [token, isLoading]);

  return (
    <Stack.Navigator
      initialRouteName={token ? "Main" : "Welcome"}
      screenOptions={{ headerShown: false }}
    >
      {token ? (
        // User is logged in - show main app with drawer
        <Stack.Screen
          name="Main"
          component={DrawerNavigator}
          options={{ headerShown: false }}
        />
      ) : (
        // User is not logged in - show auth screens
        <>
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

// Main App
export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NavigationContainer>
          <AppNavigator />
        </NavigationContainer>
      </AuthProvider>
    </ThemeProvider>
  );
}