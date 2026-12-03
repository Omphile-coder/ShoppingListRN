# Weshop

Weshop is a React Native app for planning a shopping trip and checking off purchases. The interface uses a forest-green add and edit panel, warm grocery rows, and a purchase progress bar.

## App preview

<img src="assets/weshop-preview.png" alt="Weshop shopping list showing the header logo, empty list, and add-item form" width="320">

## Developer setup

Use Node.js 24 and npm. From the project directory, install the locked dependencies and start Expo.

```powershell
npm ci
npm start
```

Open the project on a phone with a compatible Expo Go client using the QR code. For an Android emulator, start the emulator first and run `npm run android`. The app uses Expo SDK 58.

## User guide

1. Enter an item name and a whole-number quantity of at least one, then tap **Add item**. Names are trimmed and compared without regard to case to catch duplicates.
2. Tap the checkbox next to an item to mark it as purchased. Tap it again to undo. The count at the top shows how many entries are purchased.
3. Tap **Edit** to change the name or quantity. Tap **Save changes** to apply the edit or **Cancel edit** to discard it.
4. Tap the **trash icon** on an item, then choose **Delete** to remove it or **Cancel** to keep it.
5. Reopen the app to see the list saved on that device. If storage reports an error, use **Retry loading** or **Retry save**.

A banner confirms each add, edit, or deletion and disappears after three seconds. Input errors stay beside the form.

## How the app works

- `App.tsx` sets up the safe-area and Redux providers.
- `src/ShoppingScreen.tsx` renders the list and form. It keeps incomplete input local and dispatches completed actions to Redux.
- `src/list.ts` defines the item type, actions, and reducer. `src/store.ts` configures the store and typed hooks.
- `src/PersistedShoppingScreen.tsx` restores the saved list before opening the main screen and subscribes to changes. `src/listStorage.ts` validates saved data and writes snapshots to AsyncStorage in order.
- `src/DeleteItemDialog.tsx` handles confirmation. `src/theme.ts` contains shared colors and outlines.

## Verification

```powershell
npm test
npm run typecheck
```

The Redux integration suite covers add, edit, purchase toggles, deletion, missing IDs, and actions on restored items.

### Device checklist

The checks below passed before the layout refresh. Repeat them when reviewing the new layout.

- [x] Add two items. Check that zero quantities and duplicate names show errors.
- [x] Check that a blank name shows an error.
- [x] Mark an item as purchased, edit its name and quantity, and confirm it stays checked.
- [x] Start typing a new item, edit an existing item, then cancel. Check that the original add draft returns.
- [x] Cancel one deletion, then confirm another and check that the removal message appears.
- [x] Force-close and reopen the app. Check that item names, quantities, purchase status, and deletions survive the restart.
- [x] Delete the last item and reopen again. Confirm the empty list stays empty.
