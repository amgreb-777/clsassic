-- Службовий ключ планувальника: захист на рівні рядків і без прямих прав для ролей API.
-- Доступ лише через функції security definer (verify_cron_key, price_tick), які працюють від власника таблиці.
alter table private.app_secrets enable row level security;
revoke all on private.app_secrets from public, anon, authenticated;
