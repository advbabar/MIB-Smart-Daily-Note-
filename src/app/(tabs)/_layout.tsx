import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { ComponentProps } from 'react';
import { Pressable } from 'react-native';
import { C } from '../../theme';

const icon = (name: ComponentProps<typeof Ionicons>['name']) =>
  ({ color, size }: { color: unknown; size: number }) => <Ionicons name={name} color={color as string} size={size} />;

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{
      tabBarActiveTintColor: C.accent,
      headerRight: () => (
        <Pressable accessibilityLabel="Settings" onPress={() => router.push('/settings')} style={{ paddingHorizontal: 16 }}>
          <Ionicons name="settings-outline" size={22} color={C.accent} />
        </Pressable>
      ),
    }}>
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: icon('today-outline') }} />
      <Tabs.Screen name="notes" options={{ title: 'Notes', tabBarIcon: icon('document-text-outline') }} />
      <Tabs.Screen name="calendar" options={{ title: 'Calendar', tabBarIcon: icon('calendar-outline') }} />
      <Tabs.Screen name="ai" options={{ title: 'AI Hub', tabBarIcon: icon('sparkles-outline') }} />
    </Tabs>
  );
}
