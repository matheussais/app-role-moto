import { TabList, TabSlot, TabTrigger, Tabs, type TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent } from '@/constants/theme';
import { useSport } from '@/lib/sport';

// No navegador, abas embaixo como no celular (as abas nativas não existem na web).
export default function AppTabs() {
  const sport = useSport();
  return (
    <Tabs>
      <TabSlot style={{ flex: 1 }} />
      <TabList asChild>
        <ThemedView type="backgroundElement" style={styles.bar}>
          <TabTrigger name="index" href="/" asChild>
            <TabButton icon="map-marker-radius">Grupo</TabButton>
          </TabTrigger>
          <TabTrigger name="explorar" href="/explorar" asChild>
            <TabButton icon="compass-outline">Explorar</TabButton>
          </TabTrigger>
          <TabTrigger name="feed" href="/feed" asChild>
            <TabButton icon={sport.icon}>Feed</TabButton>
          </TabTrigger>
          <TabTrigger name="garagem" href="/garagem" asChild>
            <TabButton icon="garage-variant">{sport.garage}</TabButton>
          </TabTrigger>
          <TabTrigger name="perfil" href="/perfil" asChild>
            <TabButton icon="account-circle-outline">Perfil</TabButton>
          </TabTrigger>
        </ThemedView>
      </TabList>
    </Tabs>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'> & { icon: IconName };

function TabButton({ children, isFocused, icon, ...props }: TabButtonProps) {
  const theme = useTheme();
  const color = isFocused ? Accent : theme.textSecondary;
  return (
    <Pressable {...props} style={styles.tab}>
      <View style={[styles.pill, isFocused && { backgroundColor: 'rgba(255,106,19,0.12)' }]}>
        <Icon name={icon} size={24} color={color} />
      </View>
      <ThemedText type="small" style={{ color, fontSize: 12, lineHeight: 15, fontWeight: isFocused ? '700' : '600' }}>
        {children}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 8,
    paddingBottom: 14,
    boxShadow: '0px -1px 0px rgba(20,22,26,0.06), 0px -6px 18px rgba(20,22,26,0.05)',
  },
  tab: {
    minHeight: 48,
    minWidth: 64,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  pill: { borderRadius: 999, paddingHorizontal: 16, paddingVertical: 3 },
});
