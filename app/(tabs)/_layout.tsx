import { useWindowDimensions } from 'react-native';
import { WaterProvider } from '@/hooks/Water';
import { Tabs } from 'expo-router';
import { ChartSpline as Clock, LayoutDashboard as Droplets, Bell as AlertTriangle, Map, Sparkles as MessageCircle } from 'lucide-react-native';

export default function TabLayout() {
  const desktop = useWindowDimensions().width >= 1050;
  return (
    <WaterProvider><Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          display: desktop ? 'none' : 'flex',
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E5E7EB',
          paddingBottom: 8,
          paddingTop: 8,
          height: 68,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 4,
        },
        tabBarActiveTintColor: '#007e78',
        tabBarInactiveTintColor: '#577083',
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Monitor',
          tabBarIcon: ({ size, color }) => (
            <Droplets size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="reading"
        options={{
          title: 'Forecast',
          tabBarIcon: ({ size, color }) => <Clock size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: 'Alerts',
          tabBarIcon: ({ size, color }) => (
            <AlertTriangle size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Map',
          tabBarIcon: ({ size, color }) => (
            <Map size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="chatbot"
        options={{
          title: 'Assistant',
          tabBarIcon: ({ size, color }) => (
            <MessageCircle size={size} color={color} />
          ),
        }}
      />
    </Tabs></WaterProvider>
  );
}