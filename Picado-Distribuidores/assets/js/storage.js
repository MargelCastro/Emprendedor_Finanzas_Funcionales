const PENDING_QUEUE_KEY = 'picado_pending_records';

function readQueue() {
  try {
    const raw = localStorage.getItem(PENDING_QUEUE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('No se pudo leer la cola local:', error);
    return [];
  }
}

function writeQueue(items) {
  localStorage.setItem(PENDING_QUEUE_KEY, JSON.stringify(items));
}

export function generateLocalUuid() {
  if (window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }

  return `uuid_${Date.now()}_${Math.random().toString(16).slice(2, 10)}`;
}

export function savePendingRecord(type, payload) {
  const queue = readQueue();
  const record = {
    uuid_local: generateLocalUuid(),
    type,
    payload,
    created_at: new Date().toISOString()
  };

  queue.push(record);
  writeQueue(queue);
  return record;
}

export function getPendingRecords(type = null) {
  const queue = readQueue();
  if (!type) return queue;
  return queue.filter((item) => item.type === type);
}

export function removePendingRecord(uuidLocal) {
  const queue = readQueue();
  const filtered = queue.filter((item) => item.uuid_local !== uuidLocal);
  writeQueue(filtered);
}