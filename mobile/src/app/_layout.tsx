import { PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, useFonts } from '@expo-google-fonts/plus-jakarta-sans';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Fragment, useEffect } from 'react';
import { useColorScheme, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, T } from '@/components/ui';
import { StoreProvider, useStore } from '@/lib/store';
import { useReminders } from '@/lib/useReminders';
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
  const [loaded] = useFonts({ PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold });
  useEffect(() => { if (loaded) SplashScreen.hideAsync(); }, [loaded]);
  if (!loaded) return null;

  return (
    <StoreProvider>
      <Themed />
    </StoreProvider>
  );
}

/** Screens with a picture or colour right up to the top edge, or with their own cover. */
const TO_THE_TOP = ['(tabs)', 'welcome', 'login', 'pro', 'snap', 'meal/[id]'];

/** Keeps scrolled text from running under the clock. */
function TopCover() {
  const { top } = useSafeAreaInsets();
  return <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: top, backgroundColor: `${C.bg}F0` }} />;
}

/** Applies the chosen theme, then remounts every screen when it changes so all colours update. */
function Themed() {
  const { state } = useStore();
  const system = useColorScheme();
  useReminders();
  const theme = state.theme === 'auto' ? (system === 'dark' ? 'dark' : 'light') : state.theme;
  applyTheme(theme);
  return (
    <Fragment key={theme}>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'slide_from_right', freezeOnBlur: true }}
        screenLayout={({ children, route }) => <>{children}{!TO_THE_TOP.includes(route.name) && <TopCover />}</>}>
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="welcome" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="login" options={{ animation: 'fade' }} />
        <Stack.Screen name="setup" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="pro" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="body" />
        <Stack.Screen name="reminders" />
        <Stack.Screen name="account" />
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
