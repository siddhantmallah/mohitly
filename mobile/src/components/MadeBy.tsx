import { Linking, View } from 'react-native';
import { C } from '@/theme/tokens';
import { Icon } from './Icon';
import { PressScale } from './Motion';
import { T } from './ui';

/** The maker's credit, at the foot of Profile and About. */
export function MadeBy() {
  return (
    <PressScale onPress={() => Linking.openURL('https://github.com/siddhantmallah')} accessibilityRole="link" accessibilityLabel="Made with love by Mr.Blanko. Opens GitHub profile"
      style={{ alignItems: 'center', gap: 6, paddingVertical: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <T w="semibold" size={12} color={C.muted}>Made with</T>
        <Icon name="heart" size={14} color="#FF4D6D" stroke={2.2} />
        <T w="semibold" size={12} color={C.muted}>by</T>
        <T w="extrabold" size={12}>Mr.Blanko</T>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.card, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 7 }}>
        <Icon name="github" size={15} />
        <T w="bold" size={12}>github.com/siddhantmallah</T>
      </View>
    </PressScale>
  );
}
