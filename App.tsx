import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from './src/context/AppContext';
import { COLORS } from './src/theme/tokens';
import { RootStackParamList, RootTabParamList } from './src/types/app';
import { AuthScreen } from './src/screens/AuthScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { EmiTrackerScreen } from './src/screens/EmiTrackerScreen';
import { NewLoanScreen } from './src/screens/NewLoanScreen';
import { KycHubScreen } from './src/screens/KycHubScreen';
import { PanAadhaarKycScreen } from './src/screens/PanAadhaarKycScreen';
import { SelfieKycScreen } from './src/screens/SelfieKycScreen';
import { VideoKycScreen } from './src/screens/VideoKycScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

const MainTabs: React.FC = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
        tabBarIcon: ({ color, size, focused }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home-outline';
          if (route.name === 'Dashboard') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'EmiTracker') {
            iconName = focused ? 'stats-chart' : 'stats-chart-outline';
          } else if (route.name === 'NewLoan') {
            iconName = focused ? 'calculator' : 'calculator-outline';
          } else if (route.name === 'KycHub') {
            iconName = focused ? 'shield-checkmark' : 'shield-checkmark-outline';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ title: 'Home' }}
      />
      <Tab.Screen
        name="EmiTracker"
        component={EmiTrackerScreen}
        options={{ title: 'EMIs' }}
      />
      <Tab.Screen
        name="NewLoan"
        component={NewLoanScreen}
        options={{ title: 'New Loan' }}
      />
      <Tab.Screen
        name="KycHub"
        component={KycHubScreen}
        options={{ title: 'KYC' }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: 'Account' }}
      />
    </Tab.Navigator>
  );
};

const RootNavigator: React.FC = () => {
  const { isHydrated, isAuthenticated } = useApp();

  if (!isHydrated) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="MainTabs" component={MainTabs} />
        <Stack.Screen name="PanAadhaarKyc" component={PanAadhaarKycScreen} />
        <Stack.Screen name="SelfieKyc" component={SelfieKycScreen} />
        <Stack.Screen name="VideoKyc" component={VideoKycScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
});
