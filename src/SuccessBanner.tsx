import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, Text, View } from 'react-native';
import { colors, outline } from './theme';

// Announce successful changes without moving focus away from the list or form.
export function SuccessBanner({ message }: { message: string }) {
  return (
    <View style={styles.banner}>
      <View importantForAccessibility="no-hide-descendants">
        <Feather name="check-circle" size={18} color={colors.forest} />
      </View>
      <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    ...outline, marginHorizontal: 12, marginBottom: 4, paddingHorizontal: 12, paddingVertical: 8,
    flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, backgroundColor: colors.blue,
  },
  message: { flex: 1, color: colors.ink, fontSize: 14, fontWeight: '600' },
});
