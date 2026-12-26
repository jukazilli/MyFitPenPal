-- MyFitPenPal x Satortenet | Migration 005
-- Assinaturas Web Push (RFC 8291/8292) e log idempotente de envios por usuário.
-- Sem BEGIN/COMMIT explícito: executada em transação atômica pelo migrador (db-cli.mjs) e compatível com PGlite.

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  endpoint text NOT NULL CHECK (char_length(endpoint) BETWEEN 16 AND 2048),
  p256dh text NOT NULL CHECK (char_length(p256dh) BETWEEN 40 AND 256),
  auth_secret text NOT NULL CHECK (char_length(auth_secret) BETWEEN 8 AND 128),
  user_agent text CHECK (user_agent IS NULL OR char_length(user_agent) <= 512),
  timezone text NOT NULL DEFAULT 'America/Sao_Paulo' CHECK (char_length(timezone) BETWEEN 3 AND 64),
  active boolean NOT NULL DEFAULT true,
  revoked_at timestamptz,
  last_accepted_at timestamptz,
  last_error_code text CHECK (last_error_code IS NULL OR char_length(last_error_code) <= 64),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, endpoint)
);

CREATE INDEX IF NOT EXISTS push_subscriptions_active_idx
  ON push_subscriptions (user_id)
  WHERE active = true AND revoked_at IS NULL;

DROP TRIGGER IF EXISTS trg_push_subscriptions_updated_at ON push_subscriptions;
CREATE TRIGGER trg_push_subscriptions_updated_at
  BEFORE UPDATE ON push_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS push_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  dedupe_key text NOT NULL CHECK (char_length(dedupe_key) BETWEEN 4 AND 256),
  kind text NOT NULL CHECK (char_length(kind) BETWEEN 2 AND 64),
  sent_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, dedupe_key)
);

CREATE INDEX IF NOT EXISTS push_deliveries_sent_at_idx
  ON push_deliveries (sent_at);

ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_subscriptions FORCE ROW LEVEL SECURITY;
ALTER TABLE push_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_deliveries FORCE ROW LEVEL SECURITY;

REVOKE ALL ON push_subscriptions FROM PUBLIC;
REVOKE ALL ON push_deliveries FROM PUBLIC;

DROP POLICY IF EXISTS push_subscriptions_owner_policy ON push_subscriptions;
CREATE POLICY push_subscriptions_owner_policy ON push_subscriptions
  FOR ALL
  USING (user_id = (SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid))
  WITH CHECK (user_id = (SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid));

DROP POLICY IF EXISTS push_deliveries_owner_policy ON push_deliveries;
CREATE POLICY push_deliveries_owner_policy ON push_deliveries
  FOR ALL
  USING (user_id = (SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid))
  WITH CHECK (user_id = (SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid));

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'myfitpenpal_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
      push_subscriptions,
      push_deliveries
    TO myfitpenpal_app;
  END IF;
END;
$$;
