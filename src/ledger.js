/**
 * SRCP v5.0 - Ledger System
 * 
 * Immutable, append-only log of all actions
 * Each entry is cryptographically signed
 */

import { Canonical } from './canonical.js';
import { Identity } from './identity.js';

export class LedgerEntry {
  constructor(action, data, signature, publicKey, timestamp) {
    this.action = action;
    this.data = data;
    this.signature = signature;
    this.publicKey = publicKey;
    this.timestamp = timestamp;
    this.hash = null;
  }

  /**
   * Create and sign a new ledger entry
   * 
   * @param {Identity} identity - User's identity
   * @param {string} action - Action type
   * @param {object} data - Action data
   * @returns {Promise<LedgerEntry>}
   */
  static async create(identity, action, data = {}) {
    const timestamp = Date.now();
    
    const payload = {
      action,
      data,
      timestamp,
      did: identity.did
    };

    const signature = await identity.sign(payload);
    const entry = new LedgerEntry(
      action,
      data,
      signature,
      identity.publicKeyJWK,
      timestamp
    );

    // Calculate entry hash
    entry.hash = await Canonical.hash({
      action: entry.action,
      data: entry.data,
      signature: entry.signature,
      timestamp: entry.timestamp
    });

    return entry;
  }

  /**
   * Verify the signature on this entry
   * 
   * @returns {Promise<boolean>}
   */
  async verify() {
    const payload = {
      action: this.action,
      data: this.data,
      timestamp: this.timestamp,
      did: await Identity.generateDID(this.publicKey)
    };

    return await Identity.verify(this.publicKey, payload, this.signature);
  }

  /**
   * Export entry to JSON
   */
  toJSON() {
    return {
      action: this.action,
      data: this.data,
      signature: this.signature,
      publicKey: this.publicKey,
      timestamp: this.timestamp,
      hash: this.hash
    };
  }

  /**
   * Import entry from JSON
   */
  static fromJSON(json) {
    const entry = new LedgerEntry(
      json.action,
      json.data,
      json.signature,
      json.publicKey,
      json.timestamp
    );
    entry.hash = json.hash;
    return entry;
  }
}

export class Ledger {
  constructor() {
    this.entries = [];
    this.verified = new Set(); // Cache of verified signatures
  }

  /**
   * Append entry to ledger
   * 
   * @param {LedgerEntry} entry
   */
  async append(entry) {
    // Verify signature
    const isValid = await entry.verify();
    if (!isValid) {
      throw new Error('Invalid signature on ledger entry');
    }

    // Check for duplicates
    if (this.entries.some(e => e.hash === entry.hash)) {
      throw new Error('Duplicate entry in ledger');
    }

    this.entries.push(entry);
    this.verified.add(entry.hash);
    
    return entry;
  }

  /**
   * Get all entries for a specific DID
   */
  getEntriesByDID(did) {
    return this.entries.filter(async (entry) => {
      const entryDID = await Identity.generateDID(entry.publicKey);
      return entryDID === did;
    });
  }

  /**
   * Get entries by action type
   */
  getEntriesByAction(action) {
    return this.entries.filter(e => e.action === action);
  }

  /**
   * Get entries in time range
   */
  getEntriesInRange(startTime, endTime) {
    return this.entries.filter(e => 
      e.timestamp >= startTime && e.timestamp <= endTime
    );
  }

  /**
   * Get latest N entries
   */
  getLatest(count = 10) {
    return this.entries.slice(-count).reverse();
  }

  /**
   * Verify all entries in ledger
   */
  async verifyAll() {
    const results = await Promise.all(
      this.entries.map(async (entry) => ({
        entry,
        valid: await entry.verify()
      }))
    );

    return {
      total: results.length,
      valid: results.filter(r => r.valid).length,
      invalid: results.filter(r => !r.valid),
      allValid: results.every(r => r.valid)
    };
  }

  /**
   * Export ledger to JSON
   */
  export() {
    return {
      version: '5.0.0',
      entries: this.entries.map(e => e.toJSON()),
      count: this.entries.length,
      exported: Date.now()
    };
  }

  /**
   * Import ledger from JSON
   */
  static async import(data) {
    if (data.version !== '5.0.0') {
      throw new Error(`Unsupported ledger version: ${data.version}`);
    }

    const ledger = new Ledger();
    
    for (const entryData of data.entries) {
      const entry = LedgerEntry.fromJSON(entryData);
      
      // Verify before adding
      const isValid = await entry.verify();
      if (!isValid) {
        console.warn('Skipping invalid entry:', entry.hash);
        continue;
      }

      ledger.entries.push(entry);
      ledger.verified.add(entry.hash);
    }

    return ledger;
  }

  /**
   * Get ledger statistics
   */
  getStats() {
    const actionCounts = {};
    const userCounts = {};

    for (const entry of this.entries) {
      // Count by action type
      actionCounts[entry.action] = (actionCounts[entry.action] || 0) + 1;

      // Count by user (approximate via public key)
      const keyStr = JSON.stringify(entry.publicKey);
      userCounts[keyStr] = (userCounts[keyStr] || 0) + 1;
    }

    const timestamps = this.entries.map(e => e.timestamp);
    const oldest = Math.min(...timestamps);
    const newest = Math.max(...timestamps);

    return {
      totalEntries: this.entries.length,
      uniqueUsers: Object.keys(userCounts).length,
      actionTypes: actionCounts,
      timeRange: {
        oldest: oldest,
        newest: newest,
        spanMs: newest - oldest
      },
      verified: this.verified.size
    };
  }

  /**
   * Clear ledger (use with caution!)
   */
  clear() {
    this.entries = [];
    this.verified.clear();
  }

  /**
   * Get size in bytes (approximate)
   */
  getSize() {
    const json = JSON.stringify(this.export());
    return new Blob([json]).size;
  }
}
