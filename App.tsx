import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { store } from './src/store';
import { ShoppingScreen } from './src/ShoppingScreen';

// Mount the Redux store and safe-area measurements once for the app.
export default function App() {
  return (
    <SafeAreaProvider>
      <Provider store={store}>
        <ShoppingScreen />
      </Provider>
    </SafeAreaProvider>
  );
}
