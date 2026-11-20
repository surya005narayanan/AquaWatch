import { db, removeSyncQueueItem, updateSyncRetry } from '../database/db';
import { api } from './api';

const MAX_RETRIES = 5;

/**
 * Synchronize all pending reports currently queued in IndexedDB
 * @param {Function} onProgress Optional progress callback ({ total, processed, current })
 * @returns {Promise<{ successful: number, failed: number, total: number }>}
 */
export async function synchronizePendingReports(onProgress) {
  const queue = await db.syncQueue.toArray();
  const total = queue.length;

  if (total === 0) {
    return { successful: 0, failed: 0, total: 0 };
  }

  let successful = 0;
  let failed = 0;

  for (let i = 0; i < queue.length; i++) {
    const item = queue[i];

    if (onProgress) {
      onProgress({ total, processed: i, current: item.clientReportId });
    }

    // Skip if exponential backoff delay is still in the future
    if (item.nextRetryTime && Date.now() < item.nextRetryTime) {
      failed++;
      continue;
    }

    try {
      // Send payload with clientReportId for idempotency
      const response = await api.createReport(item.payload);

      if (response && response.success && response.report) {
        // Success or Idempotent acknowledgment
        await removeSyncQueueItem(item.clientReportId, response.report);
        successful++;
      } else {
        throw new Error(response.error || 'Server rejected report submission.');
      }
    } catch (error) {
      console.warn(`[Sync] Failed to sync report ${item.clientReportId}:`, error.message);
      failed++;

      if (item.retryCount >= MAX_RETRIES) {
        // Keep in queue but mark with high delay so it doesn't spin endlessly
        await db.syncQueue.update(item.clientReportId, {
          lastError: `Max retries exceeded (${MAX_RETRIES}): ${error.message}. Use 'Retry Now' to attempt manually.`,
          nextRetryTime: Date.now() + 60 * 1000,
        });
      } else {
        await updateSyncRetry(item.clientReportId, item.retryCount || 0, error.message);
      }
    }
  }

  if (onProgress) {
    onProgress({ total, processed: total, current: null });
  }

  return { successful, failed, total };
}
