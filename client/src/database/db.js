import Dexie from 'dexie';

export class AquaWatchDB extends Dexie {
  constructor() {
    super('AquaWatchDB');
    this.version(1).stores({
      // Drafts: reports saved locally before the user decides to submit
      drafts: '++id, clientReportId, category, status, savedAt',
      // SyncQueue: reports submitted while offline or pending server synchronization
      syncQueue: 'clientReportId, status, retryCount, nextRetryTime, createdAt',
      // CachedReports: local copy of user reports for instant offline viewing
      cachedReports: 'clientReportId, id, status, category, updatedAt',
    });
  }
}

export const db = new AquaWatchDB();

/**
 * Generate a cryptographically secure client report UUID
 */
export function generateClientReportId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return 'rep-' + crypto.randomUUID();
  }
  return 'rep-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 9);
}

/**
 * Save or update a draft report in IndexedDB
 */
export async function saveDraft(draftData) {
  const clientReportId = draftData.clientReportId || generateClientReportId();
  const existing = await db.drafts.where('clientReportId').equals(clientReportId).first();

  const record = {
    ...draftData,
    clientReportId,
    status: 'DRAFT',
    savedAt: new Date().toISOString(),
  };

  if (existing) {
    await db.drafts.update(existing.id, record);
    return { ...record, id: existing.id };
  } else {
    const id = await db.drafts.add(record);
    return { ...record, id };
  }
}

/**
 * Get all drafts
 */
export async function getDrafts() {
  return await db.drafts.orderBy('savedAt').reverse().toArray();
}

/**
 * Delete a draft
 */
export async function deleteDraft(idOrClientReportId) {
  if (typeof idOrClientReportId === 'number') {
    await db.drafts.delete(idOrClientReportId);
  } else {
    await db.drafts.where('clientReportId').equals(idOrClientReportId).delete();
  }
}

/**
 * Enqueue a report for synchronization into IndexedDB
 */
export async function enqueueSyncReport(reportData) {
  const clientReportId = reportData.clientReportId || generateClientReportId();
  const queueItem = {
    clientReportId,
    payload: {
      ...reportData,
      clientReportId,
    },
    status: 'PENDING_SYNC',
    retryCount: 0,
    nextRetryTime: Date.now(),
    lastError: null,
    createdAt: new Date().toISOString(),
  };

  // Also cache in local cachedReports with PENDING_SYNC status
  await db.cachedReports.put({
    clientReportId,
    id: null,
    category: reportData.category,
    description: reportData.description,
    photoData: reportData.photoData || null,
    latitude: reportData.latitude || null,
    longitude: reportData.longitude || null,
    manualLocation: reportData.manualLocation || null,
    observedAt: reportData.observedAt || new Date().toISOString(),
    status: 'PENDING_SYNC',
    updatedAt: new Date().toISOString(),
  });

  // Remove from drafts if it was a draft
  await db.drafts.where('clientReportId').equals(clientReportId).delete();

  // Add to sync queue
  await db.syncQueue.put(queueItem);
  return queueItem;
}

/**
 * Get all pending sync items
 */
export async function getSyncQueue() {
  return await db.syncQueue.toArray();
}

/**
 * Remove an item from sync queue once successfully acknowledged by server
 */
export async function removeSyncQueueItem(clientReportId, serverReport) {
  await db.syncQueue.delete(clientReportId);

  // Update cachedReports with confirmed server report details
  if (serverReport) {
    await db.cachedReports.put({
      clientReportId,
      id: serverReport.id,
      category: serverReport.category,
      description: serverReport.description,
      imageUrl: serverReport.imageUrl,
      latitude: serverReport.latitude,
      longitude: serverReport.longitude,
      manualLocation: serverReport.manualLocation,
      observedAt: serverReport.observedAt,
      status: serverReport.status || 'SUBMITTED',
      createdAt: serverReport.createdAt,
      updatedAt: serverReport.updatedAt || new Date().toISOString(),
    });
  }
}

/**
 * Update sync queue retry status upon temporary failure
 */
export async function updateSyncRetry(clientReportId, retryCount, errorMessage) {
  // Exponential backoff: 2s, 4s, 8s, 16s, max 30s
  const delaySec = Math.min(Math.pow(2, retryCount + 1), 30);
  await db.syncQueue.update(clientReportId, {
    retryCount: retryCount + 1,
    nextRetryTime: Date.now() + delaySec * 1000,
    lastError: errorMessage,
  });
}
