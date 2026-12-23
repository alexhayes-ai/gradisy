-- Bảng nhận yêu cầu làm phim từ web G-Film (phim/).
-- Quyền: khách CHỈ GỬI được (không xem, sửa, xoá). Chỉ tài khoản trong bảng admins xem được. Chạy lại nhiều lần vẫn an toàn.

create table if not exists public.yeu_cau_phim (
  id              bigint generated always as identity primary key,
  tao_luc         timestamptz not null default now(),
  ma_yeu_cau      uuid not null unique,
  loai            text not null check (loai in ('ca_nhan', 'quang_cao')),
  y_tuong         text not null check (char_length(y_tuong) between 10 and 4000),
  ho_ten          text not null check (char_length(ho_ten) between 1 and 80),
  lien_he         text not null check (char_length(lien_he) between 5 and 120),
  dong_y_lien_he  boolean not null check (dong_y_lien_he),
  san_pham        text check (char_length(san_pham) <= 200),
  nguoi_xem       text check (char_length(nguoi_xem) <= 200),
  thoi_luong_giay integer check (thoi_luong_giay between 1 and 3600),
  ty_le           text check (ty_le in ('9:16', '16:9')),
  han_giao        date,
  ngan_sach       text check (char_length(ngan_sach) <= 80),
  link_tham_khao  text check (char_length(link_tham_khao) <= 500),
  nguon           text check (char_length(nguon) <= 200),
  da_lien_he      boolean not null default false
);
create index if not exists yeu_cau_phim_lien_he on public.yeu_cau_phim (lien_he, tao_luc);

alter table public.yeu_cau_phim enable row level security;

drop policy if exists "khach gui yeu cau" on public.yeu_cau_phim;
create policy "khach gui yeu cau" on public.yeu_cau_phim
  for insert to anon, authenticated with check (da_lien_he = false);

drop policy if exists "quan tri xem yeu cau" on public.yeu_cau_phim;
create policy "quan tri xem yeu cau" on public.yeu_cau_phim
  for select to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));

drop policy if exists "quan tri danh dau yeu cau" on public.yeu_cau_phim;
create policy "quan tri danh dau yeu cau" on public.yeu_cau_phim
  for update to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));

revoke all on public.yeu_cau_phim from anon, authenticated;
grant insert (ma_yeu_cau, loai, y_tuong, ho_ten, lien_he, dong_y_lien_he, san_pham, nguoi_xem, thoi_luong_giay,
              ty_le, han_giao, ngan_sach, link_tham_khao, nguon) on public.yeu_cau_phim to anon, authenticated;
grant select, update (da_lien_he) on public.yeu_cau_phim to authenticated;

-- Chặn gửi dồn: mỗi số điện thoại hoặc email tối đa 5 yêu cầu trong 24 giờ.
create or replace function public.chan_gui_don() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.yeu_cau_phim where ma_yeu_cau = new.ma_yeu_cau) then return new; end if;  -- gửi lại: để khoá unique báo trùng
  if (select count(*) from public.yeu_cau_phim where lien_he = new.lien_he and tao_luc > now() - interval '1 day') >= 5 then
    raise exception 'qua_nhieu';
  end if;
  return new;
end $$;
revoke all on function public.chan_gui_don() from public, anon, authenticated;
drop trigger if exists chan_gui_don on public.yeu_cau_phim;
create trigger chan_gui_don before insert on public.yeu_cau_phim for each row execute function public.chan_gui_don();
