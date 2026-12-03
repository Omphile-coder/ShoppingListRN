import { useRef, useState } from 'react';
import { FlatList, Keyboard, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DeleteItemDialog } from './DeleteItemDialog';
import { addItem, deleteItem, editItem, togglePurchased, type ShoppingItem } from './list';
import { useAppDispatch, useAppSelector } from './store';
import { filterItems, type PurchaseFilter } from './purchaseFilter';
import { colors, outline } from './theme';

const filterOptions: ReadonlyArray<{ value: PurchaseFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'to-buy', label: 'To buy' },
  { value: 'purchased', label: 'Purchased' },
];

const filteredEmptyMessages = {
  all: 'Add an item to get started.',
  'to-buy': 'There are no items left to buy.',
  purchased: 'Check off an item to see it here.',
};

type ItemRowProps = { item: ShoppingItem; onToggle: () => void; onEdit: () => void; onDelete: () => void };

// Keep editing separate from the checkbox so each action has its own touch target.
function ItemRow({ item, onToggle, onEdit, onDelete }: ItemRowProps) {
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={`${item.name}, quantity ${item.quantity}`}
        accessibilityState={{ checked: item.purchased }}
        onPress={onToggle}
        style={({ pressed }) => [styles.rowCheckbox, pressed && styles.pressed]}
      >
        <View style={[styles.checkbox, item.purchased && styles.checked]}>
          <Text style={styles.label}>{item.purchased ? '✓' : ''}</Text>
        </View>
        <Text style={[styles.itemName, item.purchased && styles.purchased]}>{item.name}</Text>
        <Text style={styles.quantity}>×{item.quantity}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Edit ${item.name}`}
        onPress={onEdit}
        style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
      >
        <Text style={styles.label}>Edit</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Delete ${item.name}`}
        onPress={onDelete}
        style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}
      >
        <Text style={styles.removeLabel}>×</Text>
      </Pressable>
    </View>
  );
}

// Connects the form and item rows to Redux while keeping unfinished input local.
export function ShoppingScreen() {
  const items = useAppSelector(state => state.list);
  const dispatch = useAppDispatch();
  const listRef = useRef<FlatList<ShoppingItem>>(null);
  const [editingId, setEditingId] = useState<string>();
  const [addDraft, setAddDraft] = useState({ name: '', quantity: '1' });
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [feedback, setFeedback] = useState<{ message: string; error: boolean }>();
  const [pendingDeleteId, setPendingDeleteId] = useState<string>();
  const pendingDeleteItem = items.find(item => item.id === pendingDeleteId);
  const [filter, setFilter] = useState<PurchaseFilter>('all');
  const visibleItems = filterItems(items, filter);
  const purchased = items.filter(item => item.purchased).length;

  // Keep unfinished add input available when the shopper finishes or cancels an edit.
  function startEditing(item: ShoppingItem) {
    if (editingId === undefined) setAddDraft({ name, quantity });
    setEditingId(item.id);
    setName(item.name);
    setQuantity(String(item.quantity));
    setFeedback(undefined);
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }

  function closeEditor() {
    setEditingId(undefined);
    setName(addDraft.name);
    setQuantity(addDraft.quantity);
    setFeedback(undefined);
  }

  // Leave the item and any open draft intact until the user confirms deletion.
  function requestDeletion(id: string) {
    Keyboard.dismiss();
    setPendingDeleteId(id);
  }

  function confirmDeletion() {
    if (!pendingDeleteItem) return;

    dispatch(deleteItem(pendingDeleteItem.id));
    if (editingId === pendingDeleteItem.id) closeEditor();
    setPendingDeleteId(undefined);
    setFeedback({ message: `${pendingDeleteItem.name} removed.`, error: false });
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }

  // Apply the same validation to both modes and exclude the edited item from duplicate checks.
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
    if (items.some(item => item.id !== editingId && item.name.toLowerCase() === trimmedName.toLowerCase())) {
      setFeedback({ message: 'That item is already on your list.', error: true });
      return;
    }
    if (editingId !== undefined) {
      dispatch(editItem({ id: editingId, name: trimmedName, quantity: count }));
      closeEditor();
      setFeedback({ message: `${trimmedName} updated.`, error: false });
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
          ref={listRef}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
          data={visibleItems}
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
                <Text accessibilityRole="header" style={styles.label}>{editingId === undefined ? 'Add an item' : 'Edit item'}</Text>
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
                  <Text style={styles.label}>{editingId === undefined ? '+ Add item' : 'Save changes'}</Text>
                </Pressable>
                {editingId !== undefined && (
                  <Pressable accessibilityRole="button" onPress={closeEditor} style={styles.editButton}>
                    <Text style={styles.label}>Cancel edit</Text>
                  </Pressable>
                )}
                {feedback && (
                  <Text accessibilityRole={feedback.error ? 'alert' : undefined} accessibilityLiveRegion="polite"
                    style={[styles.feedback, feedback.error && styles.error]}>{feedback.message}</Text>
                )}
              </View>
              {/* Filters change the visible rows while the purchase count covers the whole list. */}
              <View accessibilityLabel="Filter shopping items" style={styles.filters}>
                {filterOptions.map(option => (
                  <Pressable
                    key={option.value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: filter === option.value }}
                    onPress={() => setFilter(option.value)}
                    style={[styles.filterButton, filter === option.value && styles.selectedFilter]}
                  >
                    <Text style={styles.label}>{option.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text accessibilityRole="header" style={styles.label}>
                {items.length === 0 ? 'Your list is empty' : 'No matching items'}
              </Text>
              <Text style={styles.progress}>{filteredEmptyMessages[items.length === 0 ? 'all' : filter]}</Text>
            </View>
          }
          renderItem={({ item }) => (
            <ItemRow
              item={item}
              onToggle={() => dispatch(togglePurchased(item.id))}
              onEdit={() => startEditing(item)}
              onDelete={() => requestDeletion(item.id)}
            />
          )}
        />
      </KeyboardAvoidingView>
      {pendingDeleteItem && (
        <DeleteItemDialog
          itemName={pendingDeleteItem.name}
          onCancel={() => setPendingDeleteId(undefined)}
          onConfirm={confirmDeletion}
        />
      )}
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
  rowCheckbox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  editButton: {
    ...outline, minHeight: 44, paddingHorizontal: 12, borderRadius: 10,
    backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center',
  },
  removeButton: {
    ...outline, minWidth: 44, minHeight: 44, paddingHorizontal: 6, borderRadius: 10,
    backgroundColor: colors.pink, alignItems: 'center', justifyContent: 'center',
  },
  removeLabel: { color: colors.ink, fontSize: 22, fontWeight: '800' },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filterButton: {
    ...outline, minHeight: 44, paddingHorizontal: 12, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper,
  },
  selectedFilter: { backgroundColor: colors.blue },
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
