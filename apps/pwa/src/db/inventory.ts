import Dexie, { type Table } from 'dexie'

export type LedgerAction = 'SOLD' | 'RECEIVED' | 'RETURNED' | 'WASTED'

export interface LedgerEvent {
  id?: number
  timestamp: number
  action: LedgerAction
  sku: string
  quantity: number
  synced: boolean
  transcript: string
  needsReview?: boolean
}

class InventoryDB extends Dexie {
  ledger!: Table<LedgerEvent, number>

  constructor() {
    super('InvisibleInventory')
    this.version(1).stores({ ledger: '++id, timestamp, sku, synced' })
    this.version(2).stores({ ledger: '++id, timestamp, sku, synced, needsReview' })
  }
}

export const db = new InventoryDB()

