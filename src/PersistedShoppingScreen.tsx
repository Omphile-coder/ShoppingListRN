import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { restoreItems } from './list';
import { loadItems, saveItems } from './listStorage';
import { ShoppingScreen } from './ShoppingScreen';
import { store } from './store';
import { colors, outline } from './theme';

type LoadStatus = 'loading' | 'ready' | 'failed';

// Hold the shopping screen until saved items are loaded, then watch Redux for changes.
export function PersistedShoppingScreen() {
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [attempt, setAttempt] = useState(0);
  const [saveFailed, setSaveFailed] = useState(false);
  const retrySave = useRef<() => void>(() => undefined);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    function saveCurrentList() {
      void saveItems(store.getState().list).then(
        () => { if (active) setSaveFailed(false); },
        () => { if (active) setSaveFailed(true); },
      );
    }

    void loadItems().then(
      items => {
        if (!active) return;
        store.dispatch(restoreItems(items));
        let previousItems = store.getState().list;

        // Ignore actions that leave the list unchanged.
        unsubscribe = store.subscribe(() => {
          const currentItems = store.getState().list;
          if (previousItems === currentItems) return;
          previousItems = currentItems;
          saveCurrentList();
        });
        retrySave.current = saveCurrentList;
        setStatus('ready');
      },
      () => { if (active) setStatus('failed'); },
    );

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [attempt]);

  if (status === 'ready') {
    return (
      <View style={styles.page}>
        {saveFailed && (
          <SafeAreaView edges={['top']} style={styles.banner}>
            <Text accessibilityRole="alert" style={styles.message}>Changes could not be saved.</Text>
            <Pressable accessibilityRole="button" style={styles.button} onPress={() => retrySave.current()}>
              <Text style={styles.buttonText}>Retry save</Text>
            </Pressable>
          </SafeAreaView>
        )}
        <ShoppingScreen />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.center}>
      {status === 'loading' ? (
        <ActivityIndicator accessibilityLabel="Loading your shopping list" color={colors.ink} size="large" />
      ) : (
        <>
          <Text accessibilityRole="alert" style={styles.message}>Could not load your saved list.</Text>
          <Pressable accessibilityRole="button" style={styles.button} onPress={() => {
            setStatus('loading');
            setAttempt(value => value + 1);
          }}>
            <Text style={styles.buttonText}>Retry loading</Text>
          </Pressable>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12, backgroundColor: colors.cream },
  banner: { backgroundColor: colors.pink, paddingHorizontal: 16, paddingBottom: 12, alignItems: 'center', gap: 8 },
  message: { color: colors.ink, fontSize: 16, textAlign: 'center' },
  button: { ...outline, minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 10, backgroundColor: colors.paper },
  buttonText: { color: colors.ink, fontWeight: '800' },
});
