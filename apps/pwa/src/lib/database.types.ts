export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      vendors: {
        Row: {
          id: string
          phone: string
          created_at: string
        }
        Insert: {
          id: string
          phone: string
          created_at?: string
        }
        Update: {
          id?: string
          phone?: string
          created_at?: string
        }
        Relationships: []
      }
      ledger_events: {
        Row: {
          id: string
          vendor_id: string
          occurred_at: string
          action: string
          sku: string
          quantity: string
          transcript: string | null
          synced_at: string
        }
        Insert: {
          id?: string
          vendor_id: string
          occurred_at: string
          action: string
          sku: string
          quantity: number
          transcript?: string | null
          synced_at?: string
        }
        Update: {
          id?: string
          vendor_id?: string
          occurred_at?: string
          action?: string
          sku?: string
          quantity?: number
          transcript?: string | null
          synced_at?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}
