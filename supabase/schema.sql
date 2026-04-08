-- Invisible Inventory — run in Supabase SQL Editor
-- Vendors are keyed by auth user id so RLS can use vendor_id = auth.uid().

CREATE TABLE IF NOT EXISTS public.vendors (
  id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  phone TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ledger_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL REFERENCES public.vendors (id) ON DELETE CASCADE,
  occurred_at TIMESTAMPTZ NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('SOLD', 'RECEIVED', 'RETURNED', 'WASTED')),
  sku TEXT NOT NULL,
  quantity NUMERIC NOT NULL,
  transcript TEXT,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ledger_events_vendor_occurred_idx
  ON public.ledger_events (vendor_id, occurred_at DESC);

CREATE TABLE IF NOT EXISTS public.sku_catalog (
  sku TEXT PRIMARY KEY,
  canonical_name TEXT NOT NULL,
  brand TEXT,
  category TEXT,
  unit TEXT
);

INSERT INTO public.sku_catalog (sku, canonical_name, brand, category, unit) VALUES
  ('SURF-EXCEL-1KG', 'Surf Excel Detergent 1kg', 'HUL', 'Detergent', 'kg'),
  ('PARLEG-100G', 'Parle-G Biscuits 100g', 'Parle', 'Biscuits', 'pack'),
  ('LIFEBUOY-RED-75G', 'Lifebuoy Red Soap 75g', 'HUL', 'Soap', 'bar')
ON CONFLICT (sku) DO NOTHING;

-- Auto-create vendor row when a user signs up (phone OTP).
CREATE OR REPLACE FUNCTION public.handle_new_user_vendor()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.phone IS NOT NULL AND NEW.phone <> '' THEN
    INSERT INTO public.vendors (id, phone)
    VALUES (NEW.id, NEW.phone)
    ON CONFLICT (id) DO UPDATE SET phone = EXCLUDED.phone;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_vendor ON auth.users;
CREATE TRIGGER on_auth_user_vendor
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_vendor();

ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_events ENABLE ROW LEVEL SECURITY;

-- Vendors: user can read/update own row; insert own row (fallback if trigger missed).
CREATE POLICY vendors_select_own ON public.vendors
  FOR SELECT USING (id = auth.uid());

CREATE POLICY vendors_insert_own ON public.vendors
  FOR INSERT WITH CHECK (id = auth.uid());

CREATE POLICY vendors_update_own ON public.vendors
  FOR UPDATE USING (id = auth.uid());

-- Ledger: only own rows.
CREATE POLICY ledger_select_own ON public.ledger_events
  FOR SELECT USING (vendor_id = auth.uid());

CREATE POLICY ledger_insert_own ON public.ledger_events
  FOR INSERT WITH CHECK (vendor_id = auth.uid());

CREATE POLICY ledger_update_own ON public.ledger_events
  FOR UPDATE USING (vendor_id = auth.uid());

CREATE POLICY ledger_delete_own ON public.ledger_events
  FOR DELETE USING (vendor_id = auth.uid());

-- SKU catalog: readable to authenticated vendors (no PII).
CREATE POLICY sku_catalog_read_authenticated ON public.sku_catalog
  FOR SELECT TO authenticated USING (true);
