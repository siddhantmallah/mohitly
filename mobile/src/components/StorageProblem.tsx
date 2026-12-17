// Shown when the saved diary can't be read or written. Plain on purpose: it can appear before the
// theme and store are ready.
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { Button, T } from './ui';
import { C } from '@/theme/tokens';

export function StorageProblem({ onRetry, onStartFresh }: { onRetry: () => void; onStartFresh: () => void }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, padding: 24, justifyContent: 'center', gap: 14 }}>
      <StatusBar style="dark" />
      <T w="extrabold" size={24}>Your diary could not be opened</T>
      <T size={14} color={C.muted} style={{ lineHeight: 21 }}>
        The file on this phone did not read properly. Nothing has been deleted. Try again first. If it keeps failing, start again and restore your last backup from Profile, Backup & restore.
      </T>
      <Button title="Try again" icon="refresh" onPress={onRetry} />
      <Button title="Start again and keep the old file" tone="white" onPress={onStartFresh} />
    </View>
  );
}

StorageProblem.Banner = function Banner() {
  return (
    <SafeAreaInsetsContext.Consumer>
      {(i) => (
        <View accessibilityRole="alert" style={{ backgroundColor: '#B4300A', paddingTop: (i?.top ?? 0) + 8, paddingBottom: 10, paddingHorizontal: 18 }}>
          <T w="bold" size={12} color="#fff">Not saved: this phone may be out of space. Free some up and your changes will save.</T>
        </View>
      )}
    </SafeAreaInsetsContext.Consumer>
  );
};
