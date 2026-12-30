-- Supabase pg_cron schedules for Spendly automated emails.
-- Prerequisites: pg_cron and pg_net extensions enabled, plus Vault secrets
-- named 'project_url' and 'service_role_key'.

-- 1. Weekly AI spending tips: every Monday at 09:00 UTC
select cron.schedule(
  'weekly-tips',
  '0 9 * * 1',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/weekly-tips',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key'),
      'Content-Type', 'application/json'
    )
  );
  $$
);

-- 2. Weekly budget alerts (80% & 100% thresholds): every Monday at 09:00 UTC
select cron.schedule(
  'weekly-budget-alerts',
  '0 9 * * 1',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/check-budget-alerts',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key'),
      'Content-Type', 'application/json'
    )
  );
  $$
);

-- 3. Monthly financial summary: 1st of every month at 09:00 UTC
select cron.schedule(
  'monthly-summary',
  '0 9 1 * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/monthly-summary',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key'),
      'Content-Type', 'application/json'
    )
  );
  $$
);
