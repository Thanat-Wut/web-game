REVOKE CREATE ON SCHEMA public FROM PUBLIC;
CREATE TABLE accounts (
  account_id uuid PRIMARY KEY,
  issuer text NOT NULL CHECK (issuer = 'local-dev'),
  subject uuid NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(issuer,subject)
);
CREATE TABLE characters (
  character_id uuid PRIMARY KEY,
  owner_account_id uuid UNIQUE NOT NULL REFERENCES accounts(account_id),
  schema_version integer NOT NULL DEFAULT 1 CHECK (schema_version=1),
  display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 24),
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  appearance jsonb NOT NULL CHECK (jsonb_typeof(appearance)='object'),
  asset_catalog_version text NOT NULL DEFAULT 'catalog-1' CHECK (asset_catalog_version='catalog-1'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE dev_credentials (
  digest text PRIMARY KEY,
  account_id uuid NOT NULL UNIQUE REFERENCES accounts(account_id),
  expires_at timestamptz NOT NULL
);
GRANT SELECT, INSERT ON accounts, characters, dev_credentials TO hub_app;
GRANT UPDATE(display_name, appearance, revision, updated_at) ON characters TO hub_app;
GRANT DELETE ON dev_credentials TO hub_app;
