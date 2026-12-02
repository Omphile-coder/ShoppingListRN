import { useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { addItem, togglePurchased, type ShoppingItem } from './list';
import { useAppDispatch, useAppSelector } from './store';
import { colors, outline } from './theme';

type ItemRowProps = { item: ShoppingItem; onToggle: () => void };

// The entire row acts as a checkbox so the touch target includes the item label.
function ItemRow({ item, onToggle }: ItemRowProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={`${item.name}, quantity ${item.quantity}`}
      accessibilityState={{ checked: item.purchased }}
      onPress={onToggle}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={[styles.checkbox, item.purchased && styles.checked]}>
        <Text style={styles.label}>{item.purchased ? '✓' : ''}</Text>
      </View>
      <Text style={[styles.itemName, item.purchased && styles.purchased]}>{item.name}</Text>
      <Text style={styles.quantity}>×{item.quantity}</Text>
    </Pressable>
  );
}

// Connects the form and item rows to Redux while keeping unfinished input local.
export function ShoppingScreen() {
  const items = useAppSelector(state => state.list);
  const dispatch = useAppDispatch();
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [feedback, setFeedback] = useState<{ message: string; error: boolean }>();
  const purchased = items.filter(item => item.purchased).length;

  // Validate the draft before dispatching and reset the inputs only after an add.
  function submitItem() {
    const trimmedName = name.trim();
    const digits = quantity.trim();
    const count = Number(digits);
    if (!trimmedName) {
      setFeedback({ message: 'Enter an item name.', error: true });
      return;
    }
    if (!/^\d+$/.test(digits) || !Number.isSafeInteger(count) || count < 1) {
      setFeedback({ message: 'Enter a whole quantity of 1 or more.', error: true });
      return;
    }
    if (items.some(item => item.name.toLowerCase() === trimmedName.toLowerCase())) {
      setFeedback({ message: 'That item is already on your list.', error: true });
      return;
    }
    dispatch(addItem(trimmedName, count));
    setName('');
    setQuantity('1');
    setFeedback({ message: `${trimmedName} added.`, error: false });
  }

  return (
    <SafeAreaView style={styles.page}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
          data={items}
          keyExtractor={item => item.id}
          ListHeaderComponent={
            <View style={styles.header}>
              <View style={styles.window}>
                <View style={styles.titleBar}>
                  <Text style={styles.label}>Shopping list</Text>
                  <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.dots}>
                    {[colors.orange, colors.teal, colors.pink].map(color => (
                      <View key={color} style={[styles.dot, { backgroundColor: color }]} />
                    ))}
                  </View>
                </View>
                <View style={styles.hero}>
                  <Text accessibilityRole="header" style={styles.title}>Market List</Text>
                  <Text style={styles.progress}>{purchased} of {items.length} purchased</Text>
                </View>
              </View>
              <View style={styles.form}>
                <Text accessibilityRole="header" style={styles.label}>Add an item</Text>
                <View style={styles.fields}>
                  <View style={styles.nameField}>
                    <Text style={styles.label}>Item</Text>
                    <TextInput
                      accessibilityLabel="Item name"
                      placeholder="e.g. Apples"
                      placeholderTextColor={colors.muted}
                      value={name}
                      onChangeText={setName}
                      maxLength={80}
                      style={styles.input}
                    />
                  </View>
                  <View>
                    <Text style={styles.label}>Quantity</Text>
                    <TextInput
                      accessibilityLabel="Quantity"
                      keyboardType="number-pad"
                      value={quantity}
                      onChangeText={setQuantity}
                      maxLength={16}
                      style={styles.input}
                    />
                  </View>
                </View>
                <Pressable accessibilityRole="button" onPress={submitItem}
                  style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
                  <Text style={styles.label}>+ Add item</Text>
                </Pressable>
                {feedback && (
                  <Text accessibilityRole={feedback.error ? 'alert' : undefined} accessibilityLiveRegion="polite"
                    style={[styles.feedback, feedback.error && styles.error]}>{feedback.message}</Text>
                )}
              </View>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text accessibilityRole="header" style={styles.label}>Your list is empty</Text>
              <Text style={styles.progress}>Add an item to get started.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <ItemRow item={item} onToggle={() => dispatch(togglePurchased(item.id))} />
          )}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  fill: { flex: 1 },
  content: { alignSelf: 'center', width: '100%', maxWidth: 560, padding: 20, paddingBottom: 32, gap: 10 },
  header: { gap: 18, marginBottom: 8 },
  window: {
    ...outline, borderRadius: 20, backgroundColor: colors.paper,
    boxShadow: '5px 5px 0px #171612',
  },
  titleBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 12, borderTopLeftRadius: 17, borderTopRightRadius: 17,
    borderBottomWidth: 2, borderColor: colors.ink, backgroundColor: colors.blue,
  },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { ...outline, width: 13, height: 13, borderRadius: 7 },
  hero: { padding: 18, gap: 6 },
  title: { fontSize: 39, fontWeight: '900', color: colors.ink, letterSpacing: -1.5 },
  progress: { fontSize: 15, color: colors.muted },
  label: { fontSize: 15, fontWeight: '800', color: colors.ink },
  form: { ...outline, padding: 14, gap: 12, borderRadius: 18, backgroundColor: colors.teal },
  fields: { flexDirection: 'row', gap: 10 },
  nameField: { flex: 1 },
  input: {
    ...outline, minHeight: 48, marginTop: 6, borderRadius: 12, paddingHorizontal: 12,
    backgroundColor: colors.paper, color: colors.ink, fontSize: 16,
  },
  addButton: {
    ...outline, minHeight: 48, borderRadius: 12, backgroundColor: colors.orange,
    alignItems: 'center', justifyContent: 'center',
  },
  pressed: { opacity: 0.72 },
  feedback: { color: colors.ink, backgroundColor: colors.paper, padding: 8, borderRadius: 8 },
  error: { backgroundColor: colors.pink },
  row: {
    ...outline, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54,
    padding: 10, borderRadius: 13, backgroundColor: colors.paper,
  },
  checkbox: {
    ...outline, width: 28, height: 28, alignItems: 'center', justifyContent: 'center',
    borderRadius: 7, backgroundColor: colors.cream,
  },
  checked: { backgroundColor: colors.teal },
  itemName: { flex: 1, color: colors.ink, fontWeight: '700', fontSize: 16 },
  purchased: { textDecorationLine: 'line-through', color: colors.muted },
  quantity: { color: colors.ink, fontVariant: ['tabular-nums'], maxWidth: '45%' },
  empty: {
    ...outline, borderStyle: 'dashed', borderRadius: 16, padding: 24, gap: 7,
    alignItems: 'center', backgroundColor: colors.paper,
  },
});
