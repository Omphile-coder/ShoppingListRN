import Feather from '@expo/vector-icons/Feather';
import { useEffect, useState } from 'react';
import { FlatList, Image, Keyboard, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DeleteItemDialog } from './DeleteItemDialog';
import { addItem, deleteItem, editItem, togglePurchased, type ShoppingItem } from './list';
import { useAppDispatch, useAppSelector } from './store';
import { filterItems, type PurchaseFilter } from './purchaseFilter';
import { SuccessBanner } from './SuccessBanner';
import { colors } from './theme';

const filterOptions: ReadonlyArray<{ value: PurchaseFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'to-buy', label: 'To buy' },
  { value: 'purchased', label: 'Purchased' },
];

type ItemRowProps = { item: ShoppingItem; onToggle: () => void; onEdit: () => void; onDelete: () => void };

// Keep editing separate from the checkbox so each action has its own touch target.
function ItemRow({ item, onToggle, onEdit, onDelete }: ItemRowProps) {
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={`${item.name}, quantity ${item.quantity}`}
        aria-checked={item.purchased}
        onPress={onToggle}
        style={({ pressed }) => [styles.rowCheckbox, pressed && styles.pressed]}
      >
        <View style={[styles.checkbox, item.purchased && styles.checked]}>
          {item.purchased && <Feather name="check" size={16} color={colors.paper} />}
        </View>
        <View style={styles.itemDetails}>
          <Text style={[styles.itemName, item.purchased && styles.purchased]}>{item.name}</Text>
          <Text style={styles.quantity}>Qty {item.quantity}</Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Edit ${item.name}`}
        onPress={onEdit}
        style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
      >
        <Feather name="edit-2" size={17} color={colors.forest} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Delete ${item.name}`}
        onPress={onDelete}
        style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}
      >
        <Feather name="trash-2" size={18} color={colors.danger} />
      </Pressable>
    </View>
  );
}

// Connects the form and item rows to Redux while keeping unfinished input local.
export function ShoppingScreen() {
  const items = useAppSelector(state => state.list);
  const dispatch = useAppDispatch();
  const [editingId, setEditingId] = useState<string>();
  const [addDraft, setAddDraft] = useState({ name: '', quantity: '1' });
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [formError, setFormError] = useState<string>();
  const [success, setSuccess] = useState<{ message: string }>();
  const [pendingDeleteId, setPendingDeleteId] = useState<string>();
  const pendingDeleteItem = items.find(item => item.id === pendingDeleteId);
  const [filter, setFilter] = useState<PurchaseFilter>('all');
  const visibleItems = filterItems(items, filter);
  const emptyMessage = items.length === 0
    ? 'Add your first grocery item below.'
    : filter === 'to-buy' ? 'There are no items left to buy.' : 'Check off an item to see it here.';
  const purchased = items.filter(item => item.purchased).length;
  const progress = items.length === 0 ? 0 : (purchased / items.length) * 100;

  // Each successful action gets a fresh timer, even when its message repeats.
  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(undefined), 3000);
    return () => clearTimeout(timer);
  }, [success]);

  // Keep unfinished add input available when the shopper finishes or cancels an edit.
  function startEditing(item: ShoppingItem) {
    if (editingId === undefined) setAddDraft({ name, quantity });
    setEditingId(item.id);
    setName(item.name);
    setQuantity(String(item.quantity));
    setFormError(undefined);
  }

  function closeEditor() {
    setEditingId(undefined);
    setName(addDraft.name);
    setQuantity(addDraft.quantity);
    setFormError(undefined);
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
    setSuccess({ message: `${pendingDeleteItem.name} removed.` });
  }

  // Apply the same validation to both modes and exclude the edited item from duplicate checks.
  function submitItem() {
    const trimmedName = name.trim();
    const digits = quantity.trim();
    const count = Number(digits);
    if (!trimmedName) {
      setFormError('Enter an item name.');
      return;
    }
    if (!/^\d+$/.test(digits) || !Number.isSafeInteger(count) || count < 1) {
      setFormError('Enter a whole quantity of 1 or more.');
      return;
    }
    if (items.some(item => item.id !== editingId && item.name.toLowerCase() === trimmedName.toLowerCase())) {
      setFormError('That item is already on your list.');
      return;
    }
    if (editingId !== undefined) {
      dispatch(editItem({ id: editingId, name: trimmedName, quantity: count }));
      closeEditor();
      setSuccess({ message: `${trimmedName} updated.` });
      return;
    }
    dispatch(addItem(trimmedName, count));
    setName('');
    setQuantity('1');
    setFormError(undefined);
    setSuccess({ message: `${trimmedName} added.` });
  }

  return (
    <SafeAreaView style={styles.page}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.layout}>
          <View style={styles.heading}>
            <View style={styles.brand}>
              <Image
                accessible={false}
                importantForAccessibility="no"
                resizeMode="contain"
                source={require('../assets/weshop-logo.png')}
                style={styles.logo}
              />
              <Text accessibilityRole="header" style={styles.title}>Weshop</Text>
            </View>
            <Text style={styles.progress}>{purchased} of {items.length} purchased</Text>
            <View style={styles.progressTrack} importantForAccessibility="no-hide-descendants">
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
          </View>
          <View style={styles.filters}>
            {filterOptions.map(option => (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityState={{ selected: filter === option.value }}
                aria-pressed={filter === option.value}
                onPress={() => setFilter(option.value)}
                style={[styles.filterButton, filter === option.value && styles.activeFilter]}
              >
                <Text style={styles.label}>{option.label}</Text>
              </Pressable>
            ))}
          </View>
          <FlatList
            style={styles.fill}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            data={visibleItems}
            keyExtractor={item => item.id}
            ListEmptyComponent={
              <View style={styles.empty}>
                <View style={styles.emptyIcon} importantForAccessibility="no-hide-descendants">
                  <Feather name="shopping-bag" size={24} color={colors.forest} />
                </View>
                <Text accessibilityRole="header" style={styles.emptyTitle}>
                  {items.length === 0 ? 'Your list is empty' : 'No matching items'}
                </Text>
                <Text style={styles.emptyCopy}>{emptyMessage}</Text>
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
          {success && <SuccessBanner message={success.message} />}
          {/* The form stays within reach while the grocery rows scroll independently. */}
          <View style={styles.form}>
            <Text accessibilityRole="header" style={styles.formTitle}>{editingId === undefined ? 'Add an item' : 'Edit item'}</Text>
            <View style={styles.fields}>
              <View style={styles.nameField}>
                <Text style={styles.formLabel}>Item</Text>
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
              <View style={styles.quantityField}>
                <Text style={styles.formLabel}>Quantity</Text>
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
              <Pressable accessibilityRole="button" onPress={closeEditor} style={styles.cancelButton}>
                <Text style={styles.label}>Cancel edit</Text>
              </Pressable>
            )}
            {formError && (
              <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>{formError}</Text>
            )}
          </View>
        </View>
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
  layout: { flex: 1, alignSelf: 'center', width: '100%', maxWidth: 560 },
  heading: { paddingHorizontal: 22, paddingTop: 18, paddingBottom: 16, gap: 8 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { width: 44, height: 44 },
  title: { flexShrink: 1, fontSize: 36, fontWeight: '800', letterSpacing: -1.4, color: colors.ink },
  progress: { fontSize: 15, fontWeight: '600', color: colors.muted },
  progressTrack: { height: 5, flexDirection: 'row', backgroundColor: colors.line, borderRadius: 4, overflow: 'hidden' },
  progressFill: { backgroundColor: colors.forest },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingBottom: 10 },
  filterButton: {
    minHeight: 44, paddingHorizontal: 12, borderRadius: 10, justifyContent: 'center',
    borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper,
  },
  activeFilter: { backgroundColor: colors.orange, borderColor: colors.forest },
  content: { flexGrow: 1, paddingHorizontal: 16, paddingBottom: 12, gap: 8 },
  empty: {
    flex: 1, justifyContent: 'center', alignItems: 'center', minHeight: 88, padding: 18, gap: 6,
    backgroundColor: colors.paper, borderRadius: 22,
  },
  emptyIcon: {
    width: 52, height: 52, borderRadius: 26, backgroundColor: colors.cream,
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  emptyTitle: { fontSize: 19, fontWeight: '800', color: colors.ink, textAlign: 'center' },
  emptyCopy: { fontSize: 15, color: colors.muted, textAlign: 'center' },
  form: {
    backgroundColor: colors.forest, padding: 14, gap: 8, margin: 12, marginTop: 4, borderRadius: 20,
  },
  formTitle: { fontSize: 18, fontWeight: '800', color: colors.paper },
  formLabel: { fontSize: 13, fontWeight: '700', color: colors.paper },
  fields: { flexDirection: 'row', gap: 8 },
  nameField: { flex: 1, minWidth: 0 },
  quantityField: { width: 90 },
  input: {
    minHeight: 44, marginTop: 4, borderRadius: 10, paddingHorizontal: 10,
    backgroundColor: colors.paper, color: colors.ink, fontSize: 16,
  },
  addButton: {
    minHeight: 44, borderRadius: 10, backgroundColor: colors.orange,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12,
  },
  cancelButton: {
    minHeight: 44, borderRadius: 10, backgroundColor: colors.paper,
    alignItems: 'center', justifyContent: 'center',
  },
  label: { fontSize: 15, fontWeight: '800', color: colors.ink },
  pressed: { opacity: 0.72 },
  error: { color: colors.ink, backgroundColor: colors.pink, padding: 8, borderRadius: 8 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, borderRadius: 14,
    borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper,
  },
  rowCheckbox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingLeft: 4 },
  itemDetails: { flex: 1, gap: 3 },
  editButton: {
    minWidth: 44, minHeight: 44, borderRadius: 9,
    backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center',
  },
  removeButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  checkbox: {
    borderWidth: 1.5, borderColor: colors.forest, width: 26, height: 26,
    alignItems: 'center', justifyContent: 'center', borderRadius: 13,
  },
  checked: { backgroundColor: colors.forest },
  itemName: { color: colors.ink, fontWeight: '700', fontSize: 16 },
  purchased: { textDecorationLine: 'line-through', color: colors.muted },
  quantity: { color: colors.muted, fontVariant: ['tabular-nums'] },
});
