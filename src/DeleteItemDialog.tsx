import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, outline } from './theme';

type DeleteItemDialogProps = {
  itemName: string;
  onCancel: () => void;
  onConfirm: () => void;
};

// Keep confirmation in a modal so the item stays on the list until Delete is pressed.
export function DeleteItemDialog({ itemName, onCancel, onConfirm }: DeleteItemDialogProps) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View accessibilityViewIsModal style={styles.dialog}>
          <Text accessibilityRole="header" style={styles.title}>Delete item?</Text>
          <View style={styles.body}>
            <Text style={styles.message}>Remove {itemName} from your shopping list?</Text>
            <View style={styles.actions}>
              <Pressable accessibilityRole="button" onPress={onCancel} style={styles.button}>
                <Text style={styles.label}>Cancel</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={onConfirm} style={[styles.button, styles.deleteButton]}>
                <Text style={styles.label}>Delete</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1, padding: 24, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(23, 22, 18, 0.55)',
  },
  dialog: {
    ...outline, width: '100%', maxWidth: 400, overflow: 'hidden',
    borderRadius: 18, backgroundColor: colors.paper, boxShadow: '5px 5px 0px #171612',
  },
  title: {
    padding: 14, fontSize: 19, fontWeight: '900', color: colors.ink,
    borderBottomWidth: 2, borderColor: colors.ink, backgroundColor: colors.pink,
  },
  body: { padding: 16, gap: 16 },
  message: { color: colors.ink, fontSize: 16 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end' },
  button: {
    ...outline, minHeight: 44, paddingHorizontal: 14, borderRadius: 10,
    justifyContent: 'center', backgroundColor: colors.cream,
  },
  deleteButton: { backgroundColor: colors.pink },
  label: { color: colors.ink, fontSize: 15, fontWeight: '800' },
});
