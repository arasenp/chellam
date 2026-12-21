-- Set vault values chellam_url (https://REF.supabase.co) and chellam_token first.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('chellam-morning','* * * * *',$job$
 select net.http_post(url:=(select decrypted_secret from vault.decrypted_secrets where name='chellam_url')||'/functions/v1/morning',
 headers:=jsonb_build_object('Authorization','Bearer '||(select decrypted_secret from vault.decrypted_secrets where name='chellam_token')),
 body:='{}'::jsonb,timeout_milliseconds:=30000);
$job$);
