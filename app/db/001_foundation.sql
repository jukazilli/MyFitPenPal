-- Development migration. No patient records, no account data seeded.
-- Provision a restricted backend role separately; never use owner credentials in Worker.
BEGIN;
CREATE TABLE IF NOT EXISTS food_catalog (
  source_code text PRIMARY KEY,
  name text NOT NULL,
  category text NOT NULL,
  preparation text NOT NULL,
  energy_kcal numeric NOT NULL CHECK (energy_kcal >= 0),
  protein_g numeric NOT NULL CHECK (protein_g >= 0),
  carbs_g numeric NOT NULL CHECK (carbs_g >= 0),
  fat_g numeric NOT NULL CHECK (fat_g >= 0),
  source text NOT NULL
);
CREATE TABLE IF NOT EXISTS accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_subject text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS journal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK(kind IN ('dose','reminder','appointment','measurement','symptom','note','meal','recipe','workout')),
  local_date date NOT NULL,
  payload jsonb NOT NULL CHECK(jsonb_typeof(payload)='object'),
  revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS journal_account_date_idx ON journal_entries(account_id,local_date,kind);
ALTER TABLE journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_entries FORCE ROW LEVEL SECURITY;
CREATE POLICY journal_owner ON journal_entries
 USING(account_id = NULLIF(current_setting('app.account_id',true),'')::uuid)
 WITH CHECK(account_id = NULLIF(current_setting('app.account_id',true),'')::uuid);
-- Only a verified, authenticated server transaction may set app.account_id.
-- Ownership must derive from auth subject: never accept client account ID.
CREATE TABLE IF NOT EXISTS entitlements (
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  product_key text NOT NULL,
  status text NOT NULL CHECK(status IN('active','revoked','expired')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(account_id,product_key)
);
CREATE TABLE IF NOT EXISTS payment_events (
  provider text NOT NULL, event_id text NOT NULL,
  event_type text NOT NULL, received_at timestamptz DEFAULT now() NOT NULL,
  PRIMARY KEY(provider,event_id)
);
REVOKE ALL ON accounts,journal_entries,entitlements,payment_events FROM PUBLIC;
COMMIT;
