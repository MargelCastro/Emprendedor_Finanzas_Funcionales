import { request } from './api.js';
import { getPendingRecords, removePendingRecord } from './storage.js';

let onlineListenerBound = false;

export async function syncPendingInventory() {
  if (!navigator.onLine) {
    return { synced: 0, skipped: true };
  }

  const pendingItems = getPendingRecords('inventory_purchase');
  if (pendingItems.length === 0) {
    return { synced: 0, skipped: false };
  }

  let synced = 0;
  for (const item of pendingItems) {
    try {
      await request('createInventoryPurchase', {
        ...item.payload,
        uuid_local: item.uuid_local,
        estado_sync: 'synced'
      });
      removePendingRecord(item.uuid_local);
      synced += 1;
    } catch (error) {
      console.error('Fallo sincronizando inventario pendiente:', error);
    }
  }

  return { synced, skipped: false };
}

export function bindAutoSyncInventory() {
  if (onlineListenerBound) return;

  window.addEventListener('online', () => {
    syncPendingInventory().catch((error) => {
      console.error('No se pudo sincronizar automaticamente:', error);
    });
  });

  onlineListenerBound = true;
}