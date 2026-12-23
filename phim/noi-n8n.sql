-- Báo cho n8n mỗi khi có yêu cầu mới. CHỈ CHẠY khi đã có webhook n8n thật, sau yeu-cau-phim.sql.
-- Trước đó lưu hai giá trị trong Supabase > Vault (không ghi vào file này, kho mã đang công khai):
--   gfilm_n8n_url : địa chỉ webhook n8n
--   gfilm_n8n_key : khoá gửi kèm header x-gfilm-key
-- n8n tắt hoặc lỗi thì yêu cầu của khách vẫn được lưu.
create extension if not exists pg_net with schema extensions;

create or replace function public.bao_n8n() returns trigger
language plpgsql security definer set search_path = '' as $$
declare dia_chi text; khoa text;
begin
  select decrypted_secret into dia_chi from vault.decrypted_secrets where name = 'gfilm_n8n_url';
  select decrypted_secret into khoa    from vault.decrypted_secrets where name = 'gfilm_n8n_key';
  if dia_chi is null or khoa is null then return new; end if;
  perform net.http_post(
    url     := dia_chi,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-gfilm-key', khoa),
    body    := (to_jsonb(new) - 'id' - 'da_lien_he') || jsonb_build_object('bay', ''),
    timeout_milliseconds := 10000);
  return new;
exception when others then
  raise warning 'bao_n8n: %', sqlerrm;
  return new;
end $$;
revoke all on function public.bao_n8n() from public, anon, authenticated;
drop trigger if exists bao_n8n on public.yeu_cau_phim;
create trigger bao_n8n after insert on public.yeu_cau_phim for each row execute function public.bao_n8n();
