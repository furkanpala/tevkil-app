-- =====================================================================
-- Wipe everything and re-seed with mock data for end-to-end testing.
--
-- DESTRUCTIVE: drops all auth.users (and via cascade: public.users,
-- jobs, applications, messages).
--
-- NOT a regular migration. Run via the Supabase SQL Editor when ready.
-- Direct delete from storage.objects is blocked by Supabase; orphaned
-- avatars/docs can be cleaned manually from the dashboard if needed.
-- =====================================================================

-- ---------- Wipe (auth.users cascades to all profile/jobs data) ----

delete from auth.users;

-- ---------- Disable validation triggers during seed -----------------
--
-- These triggers enforce real-world rules (verified avukats only post,
-- stajyers can only apply to kalem, jobs must be open to accept apps).
-- We need to bypass them to seed jobs in non-open statuses with
-- already-decided applications.

alter table public.jobs disable trigger jobs_check_employer_eligibility;
alter table public.applications disable trigger applications_check_role_eligibility;

-- ---------- Mock auth.users (25 total) ------------------------------
--
-- Inserts hit the on_auth_user_created trigger which mirrors the
-- metadata into public.users. Verification + rating + bio etc. are
-- set in a follow-up update below.

-- Helper macro: build raw_user_meta_data jsonb.
-- We inline it per row for clarity.

insert into auth.users (
  id, instance_id, aud, role, email,
  email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, is_anonymous, is_sso_user
)
values
  -- ── Verified avukats (15) ──────────────────────────────────────
  ('11111111-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'mehmet.demir@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"avukat","full_name":"Av. Mehmet Demir","baro_city":"İstanbul","sicil_no":"34521","phone":"05321234567","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '180 days', now(), false, false),

  ('11111111-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'ayse.kaya@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"avukat","full_name":"Av. Ayşe Kaya","baro_city":"Ankara","sicil_no":"06892","phone":"05321234568","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '150 days', now(), false, false),

  ('11111111-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'can.yilmaz@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"avukat","full_name":"Av. Can Yılmaz","baro_city":"İzmir","sicil_no":"35124","phone":"05321234569","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '120 days', now(), false, false),

  ('11111111-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'zeynep.sahin@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"avukat","full_name":"Av. Zeynep Şahin","baro_city":"Bursa","sicil_no":"16234","phone":"05321234570","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '300 days', now(), false, false),

  ('11111111-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'emre.celik@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"avukat","full_name":"Av. Emre Çelik","baro_city":"Antalya","sicil_no":"07811","phone":"05321234571","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '90 days', now(), false, false),

  ('11111111-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'fatma.aydin@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"avukat","full_name":"Av. Fatma Aydın","baro_city":"İstanbul","sicil_no":"34988","phone":"05321234572","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '210 days', now(), false, false),

  ('11111111-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'burak.ozturk@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"avukat","full_name":"Av. Burak Öztürk","baro_city":"Ankara","sicil_no":"06234","phone":"05321234573","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '60 days', now(), false, false),

  ('11111111-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'selin.arslan@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"avukat","full_name":"Av. Selin Arslan","baro_city":"İzmir","sicil_no":"35567","phone":"05321234574","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '400 days', now(), false, false),

  ('11111111-0000-0000-0000-000000000009', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'kerem.dogan@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"avukat","full_name":"Av. Kerem Doğan","baro_city":"Konya","sicil_no":"42112","phone":"05321234575","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '45 days', now(), false, false),

  ('11111111-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'gizem.aksoy@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"avukat","full_name":"Av. Gizem Aksoy","baro_city":"Adana","sicil_no":"01334","phone":"05321234576","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '180 days', now(), false, false),

  ('11111111-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'tolga.koc@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"avukat","full_name":"Av. Tolga Koç","baro_city":"Gaziantep","sicil_no":"27445","phone":"05321234577","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '20 days', now(), false, false),

  ('11111111-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'derya.bulut@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"avukat","full_name":"Av. Derya Bulut","baro_city":"Trabzon","sicil_no":"61221","phone":"05321234578","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '500 days', now(), false, false),

  ('11111111-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'onur.ergun@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"avukat","full_name":"Av. Onur Ergün","baro_city":"İstanbul","sicil_no":"35421","phone":"05321234579","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '75 days', now(), false, false),

  ('11111111-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'pinar.tan@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"avukat","full_name":"Av. Pınar Tan","baro_city":"Eskişehir","sicil_no":"26334","phone":"05321234580","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '15 days', now(), false, false),

  ('11111111-0000-0000-0000-00000000000f', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'hakan.guler@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"avukat","full_name":"Av. Hakan Güler","baro_city":"Kayseri","sicil_no":"38221","phone":"05321234581","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '600 days', now(), false, false),

  -- ── Verified stajyers (5) ──────────────────────────────────────
  ('22222222-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'elif.kara@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"stajyer","full_name":"Stj. Elif Kara","baro_city":"İstanbul","sicil_no":"S2401","phone":"05321234590","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '40 days', now(), false, false),

  ('22222222-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'baris.tekin@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"stajyer","full_name":"Stj. Barış Tekin","baro_city":"Ankara","sicil_no":"S2402","phone":"05321234591","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '90 days', now(), false, false),

  ('22222222-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'cansu.akin@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"stajyer","full_name":"Stj. Cansu Akın","baro_city":"İzmir","sicil_no":"S2403","phone":"05321234592","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '150 days', now(), false, false),

  ('22222222-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'mert.polat@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"stajyer","full_name":"Stj. Mert Polat","baro_city":"Bursa","sicil_no":"S2404","phone":"05321234593","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '20 days', now(), false, false),

  ('22222222-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'irem.celebi@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"stajyer","full_name":"Stj. İrem Çelebi","baro_city":"İstanbul","sicil_no":"S2405","phone":"05321234594","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '60 days', now(), false, false),

  -- ── Pending verification (3) ──────────────────────────────────
  ('33333333-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'sevgi.bayrak@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"avukat","full_name":"Av. Sevgi Bayrak","baro_city":"Antalya","sicil_no":"07999","phone":"05321234600","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '3 days', now(), false, false),

  ('33333333-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'cem.uzun@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"avukat","full_name":"Av. Cem Uzun","baro_city":"Mersin","sicil_no":"33445","phone":"05321234601","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '1 day', now(), false, false),

  ('33333333-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'asli.mert@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"stajyer","full_name":"Stj. Aslı Mert","baro_city":"Sakarya","sicil_no":"S2410","phone":"05321234602","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '2 days', now(), false, false),

  -- ── Rejected verification (2) ─────────────────────────────────
  ('44444444-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'sahte.kullanici@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"avukat","full_name":"Av. Sahte Kullanıcı","baro_city":"Diyarbakır","sicil_no":"21000","phone":"05321234610","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '10 days', now(), false, false),

  ('44444444-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'gecersiz.belge@tevkil.test', now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   '{"role":"stajyer","full_name":"Stj. Geçersiz Belge","baro_city":"Hatay","sicil_no":"S0099","phone":"05321234611","iban":"TR320010009999901234567890"}'::jsonb,
   now() - interval '7 days', now(), false, false);

-- ---------- Set verification + reputation on public.users ----------

update public.users set
  verification_status = 'verified',
  verified_at = now() - interval '170 days',
  rating = 4.85, total_jobs_done = 47,
  bio = 'İstanbul Barosu''na kayıtlı, ağırlıklı olarak ticaret hukuku ve şirketler hukuku alanlarında çalışıyorum. 12 yıllık deneyim. Çağlayan ve Anadolu adliyelerinde aktifim.'
where id = '11111111-0000-0000-0000-000000000001';

update public.users set
  verification_status = 'verified',
  verified_at = now() - interval '140 days',
  rating = 4.62, total_jobs_done = 31,
  bio = 'Ceza hukuku ve idare hukuku alanlarında uzmanım. Ankara Barosu''na kayıtlıyım, Sincan ve Çankaya adliyelerinde duruşma takibi yapıyorum.'
where id = '11111111-0000-0000-0000-000000000002';

update public.users set
  verification_status = 'verified',
  verified_at = now() - interval '110 days',
  rating = 4.40, total_jobs_done = 18,
  bio = 'İş hukuku ve sosyal güvenlik hukuku alanlarında çalışmaktayım. İzmir Barosu üyesiyim.'
where id = '11111111-0000-0000-0000-000000000003';

update public.users set
  verification_status = 'verified',
  verified_at = now() - interval '290 days',
  rating = 4.95, total_jobs_done = 86,
  bio = 'Aile hukuku ve miras hukuku konusunda 18 yıllık deneyim. Bursa Barosu Disiplin Kurulu üyesi.'
where id = '11111111-0000-0000-0000-000000000004';

update public.users set
  verification_status = 'verified',
  verified_at = now() - interval '85 days',
  rating = 3.80, total_jobs_done = 7,
  bio = 'Antalya Barosu''na yeni kayıtlı genç bir avukatım. Genel hukuk pratiği yapıyorum, gayrimenkul davalarına özellikle ilgi duyuyorum.'
where id = '11111111-0000-0000-0000-000000000005';

update public.users set
  verification_status = 'verified',
  verified_at = now() - interval '200 days',
  rating = 4.78, total_jobs_done = 54,
  bio = 'Tüketici hukuku ve sigorta hukuku konularında uzman avukatım. İstanbul Anadolu Adliyesi''nde çalışıyorum.'
where id = '11111111-0000-0000-0000-000000000006';

update public.users set
  verification_status = 'verified',
  verified_at = now() - interval '50 days',
  rating = 4.10, total_jobs_done = 12,
  bio = 'Vergi hukuku ve idari yargı konularında çalışıyorum. Ankara Barosu üyesiyim.'
where id = '11111111-0000-0000-0000-000000000007';

update public.users set
  verification_status = 'verified',
  verified_at = now() - interval '390 days',
  rating = 4.92, total_jobs_done = 102,
  bio = 'İzmir Barosu''nda 25 yıllık tecrübeli avukat. Karaburun, Çeşme ve Konak adliyelerini düzenli olarak takip ediyorum.'
where id = '11111111-0000-0000-0000-000000000008';

update public.users set
  verification_status = 'verified',
  verified_at = now() - interval '40 days',
  rating = 0.00, total_jobs_done = 0,
  bio = null
where id = '11111111-0000-0000-0000-000000000009';

update public.users set
  verification_status = 'verified',
  verified_at = now() - interval '170 days',
  rating = 4.55, total_jobs_done = 23,
  bio = 'Adana ve civarındaki ilçe adliyelerinde tevkil işleri için müsaitim. Hızlı ve güvenilir.'
where id = '11111111-0000-0000-0000-00000000000a';

update public.users set
  verification_status = 'verified',
  verified_at = now() - interval '15 days',
  rating = 4.20, total_jobs_done = 4,
  bio = 'Gaziantep Barosu üyesi. Ticari uyuşmazlıklar ve icra hukuku alanında çalışıyorum.'
where id = '11111111-0000-0000-0000-00000000000b';

update public.users set
  verification_status = 'verified',
  verified_at = now() - interval '490 days',
  rating = 4.88, total_jobs_done = 73,
  bio = 'Trabzon Barosu''nda 20+ yıllık deneyim. Karadeniz Bölgesi''ndeki tüm illere tevkil hizmeti veriyorum.'
where id = '11111111-0000-0000-0000-00000000000c';

update public.users set
  verification_status = 'verified',
  verified_at = now() - interval '70 days',
  rating = 4.30, total_jobs_done = 16,
  bio = 'İstanbul Bakırköy ekibi. Aile mahkemeleri ve sulh hukuk uzmanlığım.'
where id = '11111111-0000-0000-0000-00000000000d';

update public.users set
  verification_status = 'verified',
  verified_at = now() - interval '10 days',
  rating = 5.00, total_jobs_done = 2,
  bio = 'Eskişehir''de yeni başladım. Esnaf ve şirket avukatlığı yapıyorum.'
where id = '11111111-0000-0000-0000-00000000000e';

update public.users set
  verification_status = 'verified',
  verified_at = now() - interval '590 days',
  rating = 4.65, total_jobs_done = 91,
  bio = 'Kayseri Barosu Yönetim Kurulu üyesi. İç Anadolu''da geniş bağlantı ağı.'
where id = '11111111-0000-0000-0000-00000000000f';

update public.users set
  verification_status = 'verified',
  verified_at = now() - interval '35 days',
  rating = 4.50, total_jobs_done = 8,
  bio = 'İstanbul''da staj yapıyorum, kalem işleri ve dosya çıkartma için müsaitim.'
where id = '22222222-0000-0000-0000-000000000001';

update public.users set
  verification_status = 'verified',
  verified_at = now() - interval '85 days',
  rating = 4.10, total_jobs_done = 14,
  bio = 'Ankara''da staj yapıyorum, hızlı ve titiz çalışırım.'
where id = '22222222-0000-0000-0000-000000000002';

update public.users set
  verification_status = 'verified',
  verified_at = now() - interval '140 days',
  rating = 4.75, total_jobs_done = 27,
  bio = 'İzmir''de evrak ve dosya işleriniz için yardımcı olabilirim.'
where id = '22222222-0000-0000-0000-000000000003';

update public.users set
  verification_status = 'verified',
  verified_at = now() - interval '15 days',
  rating = 0.00, total_jobs_done = 0,
  bio = null
where id = '22222222-0000-0000-0000-000000000004';

update public.users set
  verification_status = 'verified',
  verified_at = now() - interval '55 days',
  rating = 4.40, total_jobs_done = 11,
  bio = 'İstanbul Anadolu''da kalem işleri yapabilirim. Esnek saatler.'
where id = '22222222-0000-0000-0000-000000000005';

-- pending users keep verification_status='pending' (default), no update

-- rejected users
update public.users set
  verification_status = 'rejected',
  verification_rejection_reason = 'Yüklenen belge net okunamıyor. Lütfen daha yüksek çözünürlükte bir fotoğraf yükleyin.'
where id = '44444444-0000-0000-0000-000000000001';

update public.users set
  verification_status = 'rejected',
  verification_rejection_reason = 'Belge süresi geçmiş görünüyor. Güncel bir staj kimliği yükleyiniz.'
where id = '44444444-0000-0000-0000-000000000002';

-- ---------- Mock jobs ----------------------------------------------
-- Naming convention: jXX where XX is 01-99.
-- Status mix: 15 open, 5 pending_payment, 5 assigned, 5 completed.

-- ── Open jobs (15) ───────────────────────────────────────────────
insert into public.jobs (
  id, employer_id, title, description, courthouse, location, job_type,
  scheduled_at, is_urgent, agreed_price, status, created_at
)
values
  ('aaaaaaaa-0000-0000-0000-000000000001',
   '11111111-0000-0000-0000-000000000001',
   'Çağlayan 12. Asliye Hukuk - Sözlü duruşma',
   'Müvekkil adına kira bedeli tespiti davasında sözlü olarak hazır bulunulması gerekiyor. Dosya numarası 2024/1234. Beyan dilekçesi tarafımızdan hazırlanıp gönderilecek.',
   'İstanbul', 'Çağlayan Adliyesi 12. Asliye Hukuk Mahkemesi',
   'durusma', now() + interval '3 days' + interval '14 hours', true, 1500, 'open', now() - interval '6 hours'),

  ('aaaaaaaa-0000-0000-0000-000000000002',
   '11111111-0000-0000-0000-000000000002',
   'Sincan Adliyesi - Tanık ifadesi alımı',
   'İcra hukuk mahkemesinde tanık dinletme işlemi. Tanık talimatı tarafımızdan verilecek. Yaklaşık 30-40 dakika sürer.',
   'Ankara', 'Sincan Adliyesi 3. İcra Hukuk Mahkemesi',
   'ifade', now() + interval '5 days' + interval '11 hours', false, 800, 'open', now() - interval '1 day'),

  ('aaaaaaaa-0000-0000-0000-000000000003',
   '11111111-0000-0000-0000-000000000003',
   'Konak Adliyesi - Kalem dosya inceleme',
   'Aile mahkemesi dosyası incelenecek ve son ara karar fotoğrafı çekilerek tarafımıza iletilecek.',
   'İzmir', 'Konak Adliyesi Aile Mahkemesi Kalemi',
   'kalem', now() + interval '2 days' + interval '10 hours', false, 350, 'open', now() - interval '2 hours'),

  ('aaaaaaaa-0000-0000-0000-000000000004',
   '11111111-0000-0000-0000-000000000004',
   'Bursa Adliyesi - Tedbir kararı sözlü itiraz',
   'Aile mahkemesinin verdiği uzaklaştırma kararına itiraz. Beyanlarımız hazır, sadece dilekçe sunulacak ve kayıt altına alınacak.',
   'Bursa', 'Bursa Adliyesi 5. Aile Mahkemesi',
   'durusma', now() + interval '1 day' + interval '15 hours', true, 1200, 'open', now() - interval '4 hours'),

  ('aaaaaaaa-0000-0000-0000-000000000005',
   '11111111-0000-0000-0000-000000000005',
   'Antalya Adliyesi - İcra dosyası takip',
   'Müvekkil hesabına yatan bedelin reddiyatı için kalem işlemi. Vekaletname tarafımızdan iletilecektir.',
   'Antalya', 'Antalya Adliyesi 4. İcra Müdürlüğü',
   'kalem', now() + interval '4 days' + interval '14 hours', false, 450, 'open', now() - interval '1 day'),

  ('aaaaaaaa-0000-0000-0000-000000000006',
   '11111111-0000-0000-0000-000000000001',
   'Anadolu Adliyesi - Ön inceleme duruşması',
   'Tüketici uyuşmazlığında ön inceleme duruşması. Karşı tarafın itirazlarına cevap verilecek, deliller değerlendirilecek.',
   'İstanbul', 'İstanbul Anadolu Adliyesi 7. Tüketici Mahkemesi',
   'durusma', now() + interval '7 days' + interval '10 hours', false, 1800, 'open', now() - interval '3 days'),

  ('aaaaaaaa-0000-0000-0000-000000000007',
   '11111111-0000-0000-0000-000000000006',
   'Bakırköy - Aynı gün ifade ALIM',
   'Acil! Bugün öğleden sonra savcılık ifadesine eşlik. Müşteki sıfatıyla. Dosya hazır.',
   'İstanbul', 'Bakırköy Adliyesi Cumhuriyet Başsavcılığı',
   'ifade', now() + interval '8 hours', true, 2000, 'open', now() - interval '30 minutes'),

  ('aaaaaaaa-0000-0000-0000-000000000008',
   '11111111-0000-0000-0000-000000000007',
   'Çankaya Adliyesi - Vergi dava dosyası',
   'Vergi mahkemesi duruşması. Bilirkişi raporuna karşı beyan sunulacak.',
   'Ankara', 'Çankaya Adliyesi 2. Vergi Mahkemesi',
   'durusma', now() + interval '6 days' + interval '13 hours', false, 1700, 'open', now() - interval '12 hours'),

  ('aaaaaaaa-0000-0000-0000-000000000009',
   '11111111-0000-0000-0000-000000000008',
   'Karşıyaka - Evrak teslimi',
   'Sulh hukuk mahkemesine vekalet ve dilekçe teslim edilecek, alındı belgesi alınacak.',
   'İzmir', 'Karşıyaka Adliyesi Sulh Hukuk Kalemi',
   'kalem', now() + interval '3 days' + interval '10 hours', false, 300, 'open', now() - interval '5 hours'),

  ('aaaaaaaa-0000-0000-0000-00000000000a',
   '11111111-0000-0000-0000-000000000009',
   'Konya Adliyesi - Boşanma duruşması',
   'Tarafların karşılıklı boşanma davası. Anlaşmalı boşanma protokolü hazır, mahkemede sözlü olarak teyit edilecek.',
   'Konya', 'Konya Adliyesi 1. Aile Mahkemesi',
   'durusma', now() + interval '10 days' + interval '11 hours', false, 1400, 'open', now() - interval '2 days'),

  ('aaaaaaaa-0000-0000-0000-00000000000b',
   '11111111-0000-0000-0000-00000000000a',
   'Adana Adliyesi - Müşteki vekili olarak duruşma',
   'Hakaret davası. Müştekinin vekili olarak ifade verilecek. Beyan tutanak olacak.',
   'Adana', 'Adana Adliyesi 12. Asliye Ceza Mahkemesi',
   'durusma', now() + interval '9 days' + interval '14 hours', false, 1300, 'open', now() - interval '6 hours'),

  ('aaaaaaaa-0000-0000-0000-00000000000c',
   '11111111-0000-0000-0000-00000000000b',
   'Gaziantep - Karakol ifade alımı',
   'Karakolda alınacak ifade için eşlik. Şüpheli müvekkil. Detaylar telefonda görüşülecektir.',
   'Gaziantep', 'Şahinbey Polis Karakolu',
   'ifade', now() + interval '1 day' + interval '9 hours', true, 1100, 'open', now() - interval '2 hours'),

  ('aaaaaaaa-0000-0000-0000-00000000000d',
   '11111111-0000-0000-0000-00000000000c',
   'Trabzon Adliyesi - Belge alma',
   'Tapu iptali davasında ara karar sureti alınacak. Vekalet hazır.',
   'Trabzon', 'Trabzon Adliyesi 3. Asliye Hukuk Kalemi',
   'kalem', now() + interval '2 days' + interval '11 hours', false, 280, 'open', now() - interval '1 day'),

  ('aaaaaaaa-0000-0000-0000-00000000000e',
   '11111111-0000-0000-0000-00000000000d',
   'Anadolu - İhtiyati tedbir talebi',
   'Ticari uyuşmazlıkta ihtiyati tedbir kararı verilmesi için dilekçe sunulacak ve takip edilecek.',
   'İstanbul', 'İstanbul Anadolu Adliyesi 1. Asliye Ticaret Mahkemesi',
   'diger', now() + interval '4 days' + interval '13 hours', true, 2500, 'open', now() - interval '1 hour'),

  ('aaaaaaaa-0000-0000-0000-00000000000f',
   '11111111-0000-0000-0000-00000000000e',
   'Eskişehir - Sözlü yargılama',
   'Tasarrufun iptali davası. Müvekkil olmayacak, dosya hazır, beyanlar yazılı sunulmuş.',
   'Eskişehir', 'Eskişehir Adliyesi 4. Asliye Hukuk Mahkemesi',
   'durusma', now() + interval '12 days' + interval '15 hours', false, 1600, 'open', now() - interval '3 days'),

  -- ── pending_payment (5): selected applicant, awaiting payment ──
  ('bbbbbbbb-0000-0000-0000-000000000001',
   '11111111-0000-0000-0000-00000000000f',
   'Kayseri - Tanık ifadesi',
   'Tanık dinletme. Adres ve telefon bilgileri tarafımızdan iletilecektir.',
   'Kayseri', 'Kayseri Adliyesi 3. Asliye Hukuk Mahkemesi',
   'ifade', now() + interval '5 days' + interval '14 hours', false, 900, 'pending_payment', now() - interval '8 hours'),

  ('bbbbbbbb-0000-0000-0000-000000000002',
   '11111111-0000-0000-0000-000000000004',
   'Bursa - İcra takibi kalem işlemi',
   'İcra dosyasına ek talep dilekçesi sunulacak.',
   'Bursa', 'Bursa Adliyesi 7. İcra Müdürlüğü',
   'kalem', now() + interval '3 days' + interval '10 hours', false, 400, 'pending_payment', now() - interval '12 hours'),

  ('bbbbbbbb-0000-0000-0000-000000000003',
   '11111111-0000-0000-0000-000000000002',
   'Ankara Batı - Duruşmaya katılım',
   'İdare mahkemesinde sözlü duruşma. Dilekçe sunulacak ve esas hakkında savunma yapılacak.',
   'Ankara', 'Ankara Batı Adliyesi 2. İdare Mahkemesi',
   'durusma', now() + interval '6 days' + interval '11 hours', true, 2200, 'pending_payment', now() - interval '1 day'),

  ('bbbbbbbb-0000-0000-0000-000000000004',
   '11111111-0000-0000-0000-000000000008',
   'İzmir - Ön inceleme',
   'Ticari dava ön inceleme aşaması. Karşı tarafa karşı yapılan iddialara cevap.',
   'İzmir', 'İzmir Adliyesi 5. Asliye Ticaret Mahkemesi',
   'durusma', now() + interval '7 days' + interval '14 hours', false, 1900, 'pending_payment', now() - interval '2 days'),

  ('bbbbbbbb-0000-0000-0000-000000000005',
   '11111111-0000-0000-0000-000000000006',
   'Anadolu - Sulh hukuk evrak',
   'Sulh hukuk dosyasında kesinleşme şerhi alınacak.',
   'İstanbul', 'İstanbul Anadolu Adliyesi 3. Sulh Hukuk Kalemi',
   'kalem', now() + interval '2 days' + interval '11 hours', false, 320, 'pending_payment', now() - interval '5 hours'),

  -- ── assigned (5): payment held in escrow, work in progress ─────
  ('cccccccc-0000-0000-0000-000000000001',
   '11111111-0000-0000-0000-000000000001',
   'Çağlayan - Yargılama duruşması',
   'Sözlü yargılama, müdafii olarak savunma yapılacak.',
   'İstanbul', 'Çağlayan Adliyesi 8. Asliye Ceza Mahkemesi',
   'durusma', now() + interval '4 days' + interval '13 hours', true, 2400, 'assigned', now() - interval '3 days'),

  ('cccccccc-0000-0000-0000-000000000002',
   '11111111-0000-0000-0000-000000000003',
   'İzmir Karşıyaka - Tanık dinletilmesi',
   'İki tanık var. Sorular tarafımızdan hazırlanmış.',
   'İzmir', 'Karşıyaka Adliyesi 4. Asliye Hukuk Mahkemesi',
   'ifade', now() + interval '8 days' + interval '10 hours', false, 1100, 'assigned', now() - interval '2 days'),

  ('cccccccc-0000-0000-0000-000000000003',
   '11111111-0000-0000-0000-000000000007',
   'Çankaya - Tapu kaydı incelemesi',
   'Tapu sicil müdürlüğünde kayıt incelemesi ve fotoğraf çekimi.',
   'Ankara', 'Çankaya Tapu Sicil Müdürlüğü',
   'kalem', now() + interval '5 days' + interval '11 hours', false, 500, 'assigned', now() - interval '4 days'),

  ('cccccccc-0000-0000-0000-000000000004',
   '11111111-0000-0000-0000-000000000004',
   'Bursa - Aile mahkemesi davası',
   'Velayet davasında esas hakkında savunma sunulacak.',
   'Bursa', 'Bursa Adliyesi 2. Aile Mahkemesi',
   'durusma', now() + interval '11 days' + interval '14 hours', false, 1700, 'assigned', now() - interval '5 days'),

  ('cccccccc-0000-0000-0000-000000000005',
   '11111111-0000-0000-0000-00000000000c',
   'Trabzon - Sulh ceza ifadesi',
   'Müşteki olarak ifade verilecek. Müvekkil zaten orada olacak, sadece eşlik edilecek.',
   'Trabzon', 'Trabzon Adliyesi Sulh Ceza Mahkemesi',
   'ifade', now() + interval '6 days' + interval '15 hours', false, 1000, 'assigned', now() - interval '6 days'),

  -- ── completed (5): historic, for "Yaptığım İşler" ──────────────
  ('dddddddd-0000-0000-0000-000000000001',
   '11111111-0000-0000-0000-000000000001',
   'Çağlayan - Sözlü yargılama (Tamamlandı)',
   'Müvekkil lehine sonuçlandı.',
   'İstanbul', 'Çağlayan Adliyesi 4. Asliye Hukuk',
   'durusma', now() - interval '15 days', false, 1500, 'completed', now() - interval '40 days'),

  ('dddddddd-0000-0000-0000-000000000002',
   '11111111-0000-0000-0000-000000000004',
   'Bursa - Ön inceleme duruşması (Tamamlandı)',
   'Sürpriz olmadı, devam karar verildi.',
   'Bursa', 'Bursa Adliyesi 1. Aile Mahkemesi',
   'durusma', now() - interval '30 days', false, 1100, 'completed', now() - interval '50 days'),

  ('dddddddd-0000-0000-0000-000000000003',
   '11111111-0000-0000-0000-000000000008',
   'Konak - Tanık dinletilmesi (Tamamlandı)',
   'İki tanık dinletildi.',
   'İzmir', 'Konak Adliyesi 6. Asliye Hukuk',
   'ifade', now() - interval '20 days', false, 950, 'completed', now() - interval '45 days'),

  ('dddddddd-0000-0000-0000-000000000004',
   '11111111-0000-0000-0000-00000000000f',
   'Kayseri - Vergi davası (Tamamlandı)',
   'İlk derece kazanıldı.',
   'Kayseri', 'Kayseri Adliyesi 1. Vergi Mahkemesi',
   'durusma', now() - interval '60 days', false, 2000, 'completed', now() - interval '85 days'),

  ('dddddddd-0000-0000-0000-000000000005',
   '11111111-0000-0000-0000-000000000002',
   'Sincan - Kalem işi (Tamamlandı)',
   'Belgeler teslim edildi.',
   'Ankara', 'Sincan Adliyesi 3. Asliye Hukuk Kalemi',
   'kalem', now() - interval '8 days', false, 350, 'completed', now() - interval '20 days');

-- Set selected_applicant_id on non-open jobs.
update public.jobs set selected_applicant_id = '11111111-0000-0000-0000-000000000003'
  where id = 'bbbbbbbb-0000-0000-0000-000000000001';
update public.jobs set selected_applicant_id = '22222222-0000-0000-0000-000000000005'
  where id = 'bbbbbbbb-0000-0000-0000-000000000002';
update public.jobs set selected_applicant_id = '11111111-0000-0000-0000-000000000007'
  where id = 'bbbbbbbb-0000-0000-0000-000000000003';
update public.jobs set selected_applicant_id = '11111111-0000-0000-0000-000000000003'
  where id = 'bbbbbbbb-0000-0000-0000-000000000004';
update public.jobs set selected_applicant_id = '22222222-0000-0000-0000-000000000001'
  where id = 'bbbbbbbb-0000-0000-0000-000000000005';

update public.jobs set selected_applicant_id = '11111111-0000-0000-0000-000000000006'
  where id = 'cccccccc-0000-0000-0000-000000000001';
update public.jobs set selected_applicant_id = '22222222-0000-0000-0000-000000000003'
  where id = 'cccccccc-0000-0000-0000-000000000002';
update public.jobs set selected_applicant_id = '22222222-0000-0000-0000-000000000002'
  where id = 'cccccccc-0000-0000-0000-000000000003';
update public.jobs set selected_applicant_id = '11111111-0000-0000-0000-000000000008'
  where id = 'cccccccc-0000-0000-0000-000000000004';
update public.jobs set selected_applicant_id = '11111111-0000-0000-0000-00000000000a'
  where id = 'cccccccc-0000-0000-0000-000000000005';

update public.jobs set selected_applicant_id = '11111111-0000-0000-0000-000000000006'
  where id = 'dddddddd-0000-0000-0000-000000000001';
update public.jobs set selected_applicant_id = '11111111-0000-0000-0000-000000000003'
  where id = 'dddddddd-0000-0000-0000-000000000002';
update public.jobs set selected_applicant_id = '22222222-0000-0000-0000-000000000003'
  where id = 'dddddddd-0000-0000-0000-000000000003';
update public.jobs set selected_applicant_id = '11111111-0000-0000-0000-00000000000c'
  where id = 'dddddddd-0000-0000-0000-000000000004';
update public.jobs set selected_applicant_id = '11111111-0000-0000-0000-000000000007'
  where id = 'dddddddd-0000-0000-0000-000000000005';

-- ---------- Mock applications -------------------------------------
-- Open jobs: 1-5 pending applications each. Decided jobs: 1 accepted +
-- 1-3 rejected.

insert into public.applications (job_id, applicant_id, status, message, proposed_price, created_at)
values
  -- Open job j01 — 4 applicants
  ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000006', 'pending', 'Çağlayan''da müsaitim, 5 dk uzaklıktayım.', null, now() - interval '5 hours'),
  ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-0000-0000-0000-00000000000d', 'pending', 'Bu saat aralığında uygunum.', 1700, now() - interval '4 hours'),
  ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000004', 'pending', null, null, now() - interval '3 hours'),
  ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-0000-0000-0000-00000000000f', 'pending', 'Kayseri''den haftada bir İstanbul''a iniyorum, salı uygun.', null, now() - interval '2 hours'),

  -- Open job j02 — 2 applicants
  ('aaaaaaaa-0000-0000-0000-000000000002', '11111111-0000-0000-0000-000000000007', 'pending', 'Sincan''da çalışıyorum, çok uygunum.', null, now() - interval '20 hours'),
  ('aaaaaaaa-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000002', 'pending', 'Stajyerim ama tanık dinletme deneyimim var.', 700, now() - interval '12 hours'),

  -- Open job j03 (kalem) — 3 applicants (incl. stajyer)
  ('aaaaaaaa-0000-0000-0000-000000000003', '22222222-0000-0000-0000-000000000003', 'pending', 'Konak''ta yakınım.', null, now() - interval '1 hour'),
  ('aaaaaaaa-0000-0000-0000-000000000003', '11111111-0000-0000-0000-000000000008', 'pending', null, 400, now() - interval '30 minutes'),

  -- Open job j04 (urgent)
  ('aaaaaaaa-0000-0000-0000-000000000004', '11111111-0000-0000-0000-000000000004', 'pending', null, null, now() - interval '3 hours'),

  -- Open j05
  ('aaaaaaaa-0000-0000-0000-000000000005', '11111111-0000-0000-0000-000000000005', 'pending', 'Antalya''da yerleşik.', null, now() - interval '20 hours'),
  ('aaaaaaaa-0000-0000-0000-000000000005', '22222222-0000-0000-0000-000000000004', 'pending', null, 350, now() - interval '5 hours'),

  -- j06
  ('aaaaaaaa-0000-0000-0000-000000000006', '11111111-0000-0000-0000-000000000001', 'pending', null, null, now() - interval '2 days'),
  ('aaaaaaaa-0000-0000-0000-000000000006', '11111111-0000-0000-0000-000000000006', 'pending', 'Anadolu''ya çok yakınım.', null, now() - interval '1 day'),

  -- j07 (urgent ifade)
  ('aaaaaaaa-0000-0000-0000-000000000007', '11111111-0000-0000-0000-000000000001', 'pending', 'Şu an bos, hemen yola çıkabilirim.', null, now() - interval '15 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000007', '11111111-0000-0000-0000-000000000006', 'pending', null, 1800, now() - interval '20 minutes'),
  ('aaaaaaaa-0000-0000-0000-000000000007', '11111111-0000-0000-0000-00000000000d', 'pending', null, null, now() - interval '5 minutes'),

  -- j08
  ('aaaaaaaa-0000-0000-0000-000000000008', '11111111-0000-0000-0000-000000000007', 'pending', 'Vergi hukuku alanında çalışıyorum.', null, now() - interval '10 hours'),
  ('aaaaaaaa-0000-0000-0000-000000000008', '11111111-0000-0000-0000-000000000002', 'pending', null, null, now() - interval '6 hours'),

  -- j09 (kalem)
  ('aaaaaaaa-0000-0000-0000-000000000009', '22222222-0000-0000-0000-000000000003', 'pending', null, 250, now() - interval '4 hours'),
  ('aaaaaaaa-0000-0000-0000-000000000009', '11111111-0000-0000-0000-000000000008', 'pending', null, null, now() - interval '3 hours'),
  ('aaaaaaaa-0000-0000-0000-000000000009', '11111111-0000-0000-0000-000000000003', 'pending', null, null, now() - interval '2 hours'),

  -- j0a (Konya)
  ('aaaaaaaa-0000-0000-0000-00000000000a', '11111111-0000-0000-0000-000000000009', 'pending', null, null, now() - interval '1 day'),

  -- j0b (Adana)
  ('aaaaaaaa-0000-0000-0000-00000000000b', '11111111-0000-0000-0000-00000000000a', 'pending', null, null, now() - interval '5 hours'),

  -- j0c (Gaziantep urgent ifade)
  ('aaaaaaaa-0000-0000-0000-00000000000c', '11111111-0000-0000-0000-00000000000b', 'pending', 'Şahinbey''de oturuyorum.', null, now() - interval '1 hour'),

  -- j0e (urgent diger)
  ('aaaaaaaa-0000-0000-0000-00000000000e', '11111111-0000-0000-0000-000000000001', 'pending', null, null, now() - interval '40 minutes'),
  ('aaaaaaaa-0000-0000-0000-00000000000e', '11111111-0000-0000-0000-000000000006', 'pending', null, 2200, now() - interval '15 minutes'),

  -- pending_payment jobs: 1 accepted + 1-2 rejected
  ('bbbbbbbb-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000003', 'accepted', null, null, now() - interval '6 hours'),
  ('bbbbbbbb-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000008', 'rejected', null, null, now() - interval '7 hours'),

  ('bbbbbbbb-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000005', 'accepted', null, 380, now() - interval '11 hours'),
  ('bbbbbbbb-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000001', 'rejected', null, null, now() - interval '10 hours'),

  ('bbbbbbbb-0000-0000-0000-000000000003', '11111111-0000-0000-0000-000000000007', 'accepted', null, null, now() - interval '20 hours'),
  ('bbbbbbbb-0000-0000-0000-000000000003', '11111111-0000-0000-0000-000000000002', 'rejected', null, null, now() - interval '23 hours'),

  ('bbbbbbbb-0000-0000-0000-000000000004', '11111111-0000-0000-0000-000000000003', 'accepted', null, null, now() - interval '1 day'),

  ('bbbbbbbb-0000-0000-0000-000000000005', '22222222-0000-0000-0000-000000000001', 'accepted', null, null, now() - interval '4 hours'),
  ('bbbbbbbb-0000-0000-0000-000000000005', '22222222-0000-0000-0000-000000000005', 'rejected', null, null, now() - interval '4 hours'),

  -- assigned jobs: 1 accepted + 1-2 rejected
  ('cccccccc-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000006', 'accepted', null, null, now() - interval '2 days'),
  ('cccccccc-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', 'rejected', null, null, now() - interval '3 days'),
  ('cccccccc-0000-0000-0000-000000000001', '11111111-0000-0000-0000-00000000000d', 'rejected', null, null, now() - interval '3 days'),

  ('cccccccc-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000003', 'accepted', null, null, now() - interval '2 days'),
  ('cccccccc-0000-0000-0000-000000000002', '11111111-0000-0000-0000-000000000003', 'rejected', null, null, now() - interval '2 days'),

  ('cccccccc-0000-0000-0000-000000000003', '22222222-0000-0000-0000-000000000002', 'accepted', null, null, now() - interval '4 days'),

  ('cccccccc-0000-0000-0000-000000000004', '11111111-0000-0000-0000-000000000008', 'accepted', null, null, now() - interval '5 days'),

  ('cccccccc-0000-0000-0000-000000000005', '11111111-0000-0000-0000-00000000000a', 'accepted', null, null, now() - interval '6 days'),

  -- completed jobs: 1 accepted, others rejected
  ('dddddddd-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000006', 'accepted', null, null, now() - interval '40 days'),
  ('dddddddd-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', 'rejected', null, null, now() - interval '40 days'),

  ('dddddddd-0000-0000-0000-000000000002', '11111111-0000-0000-0000-000000000003', 'accepted', null, null, now() - interval '50 days'),

  ('dddddddd-0000-0000-0000-000000000003', '22222222-0000-0000-0000-000000000003', 'accepted', null, null, now() - interval '45 days'),

  ('dddddddd-0000-0000-0000-000000000004', '11111111-0000-0000-0000-00000000000c', 'accepted', null, null, now() - interval '85 days'),

  ('dddddddd-0000-0000-0000-000000000005', '11111111-0000-0000-0000-000000000007', 'accepted', null, null, now() - interval '20 days');

-- ---------- Sample chat messages on assigned jobs -----------------

insert into public.messages (job_id, sender_id, body, created_at)
values
  ('cccccccc-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001',
   'Merhaba, dosya gönderiyorum. Vekaletname ek olarak.', now() - interval '2 days'),
  ('cccccccc-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000006',
   'Aldım, teşekkürler. Salı günü duruşma için hazırım.', now() - interval '2 days' + interval '5 minutes'),
  ('cccccccc-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001',
   'Teşekkürler. Müvekkilin telefonunu da gönderiyorum.', now() - interval '2 days' + interval '10 minutes'),

  ('cccccccc-0000-0000-0000-000000000002', '11111111-0000-0000-0000-000000000003',
   'Tanık listesini gönderebilir misiniz?', now() - interval '1 day'),
  ('cccccccc-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000003',
   'Tabii, ekte gönderiyorum.', now() - interval '1 day' + interval '3 hours'),

  ('bbbbbbbb-0000-0000-0000-000000000001', '11111111-0000-0000-0000-00000000000f',
   'Selam, ödeme işlemi süresinde tamamlanacak. Bilgi verirsiniz lütfen.', now() - interval '5 hours');

-- ---------- Re-enable triggers -----------------------------------

alter table public.jobs enable trigger jobs_check_employer_eligibility;
alter table public.applications enable trigger applications_check_role_eligibility;
