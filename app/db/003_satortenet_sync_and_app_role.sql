-- MyFitPenPal x Satortenet | Migration 003
-- Estado sincronizado por user_id (UUID imutável do Satortenet Account) + role NOBYPASSRLS.
-- Sem BEGIN/COMMIT explícito: executada em transação atômica pelo migrador (db-cli.mjs) e compatível com PGlite.

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS user_app_states (
  user_id uuid PRIMARY KEY,
  schema_version integer NOT NULL DEFAULT 1 CHECK (schema_version >= 1),
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  state jsonb NOT NULL CHECK (jsonb_typeof(state) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_user_app_states_updated_at ON user_app_states;
CREATE TRIGGER trg_user_app_states_updated_at
  BEFORE UPDATE ON user_app_states
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

ALTER TABLE user_app_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_app_states FORCE ROW LEVEL SECURITY;

REVOKE ALL ON user_app_states FROM PUBLIC;

DROP POLICY IF EXISTS user_app_states_owner_policy ON user_app_states;
CREATE POLICY user_app_states_owner_policy ON user_app_states
  FOR ALL
  USING (user_id = (SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid))
  WITH CHECK (user_id = (SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid));

-- Role de runtime sem privilégios administrativos (NOBYPASSRLS) para transações via Worker/Hyperdrive e prova RLS.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'myfitpenpal_app') THEN
    CREATE ROLE myfitpenpal_app NOLOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
  END IF;

  EXECUTE format('GRANT myfitpenpal_app TO %I', current_user);
  GRANT USAGE ON SCHEMA public TO myfitpenpal_app;
  GRANT SELECT ON TABLE food_catalog TO myfitpenpal_app;
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
    user_app_states,
    accounts,
    journal_entries,
    entitlements,
    payment_events
  TO myfitpenpal_app;
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE EXCEPTION 'Permissão insuficiente para criar ou configurar a role myfitpenpal_app (CREATEROLE necessário).';
END;
$$;
