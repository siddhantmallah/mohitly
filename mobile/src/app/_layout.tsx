import { Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold, useFonts } from '@expo-google-fonts/manrope';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Fragment, useEffect } from 'react';
import { useColorScheme, View } from 'react-native';
import { Button, T } from '@/components/ui';
import { StoreProvider, useStore } from '@/lib/store';
import { applyTheme, C } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync();

/** A screen failed to draw. Saved data is untouched, so say that and offer another go. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => { SplashScreen.hideAsync(); }, []);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, padding: 24, justifyContent: 'center', gap: 14 }}>
      <T w="extrabold" size={24}>Something went wrong</T>
      <T size={14} color={C.muted} style={{ lineHeight: 21 }}>Your diary is safe. Try again, or close Mohitly and open it.</T>
      <Button title="Try again" icon="refresh" onPress={retry} />
      <T size={11} color={C.muted}>{error.message}</T>
    </View>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({ Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold });
  useEffect(() => { if (loaded) SplashScreen.hideAsync(); }, [loaded]);
  if (!loaded) return null;

  return (
    <StoreProvider>
      <Themed />
    </StoreProvider>
  );
}

/** Applies the chosen theme, then remounts every screen when it changes so all colours update. */
function Themed() {
  const { state } = useStore();
  const system = useColorScheme();
  const theme = state.theme === 'auto' ? (system === 'dark' ? 'dark' : 'light') : state.theme;
  applyTheme(theme);
  return (
    <Fragment key={theme}>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'slide_from_right' }}>
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="welcome" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="snap" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="profile" options={{ presentation: 'modal' }} />
        <Stack.Screen name="add-record" options={{ presentation: 'modal' }} />
        <Stack.Screen name="add-food" options={{ presentation: 'modal' }} />
        <Stack.Screen name="meal/[id]" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="reports" />
        <Stack.Screen name="achievements" />
        <Stack.Screen name="backup" />
        <Stack.Screen name="sleep" />
        <Stack.Screen name="about" />
        <Stack.Screen name="memories" />
        <Stack.Screen name="insights" />
        <Stack.Screen name="readiness" />
        <Stack.Screen name="bank" />
        <Stack.Screen name="fasting" />
        <Stack.Screen name="future" />
        <Stack.Screen name="menu" />
        <Stack.Screen name="sugar" />
        <Stack.Screen name="portions" />
        <Stack.Screen name="privacy" />
        <Stack.Screen name="checkin" />
      </Stack>
    </Fragment>
  );
}
