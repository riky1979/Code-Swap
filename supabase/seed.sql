insert into auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  confirmation_token,
  recovery_token,
  email_change_token_new,
  email_change,
  email_change_token_current,
  reauthentication_token,
  phone_change,
  phone_change_token,
  email_change_confirm_status,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'seller@example.com',
    crypt('password123', gen_salt('bf')),
    now(),
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    0,
    '{"provider":"email","providers":["email"]}',
    '{"display_name":"minho.dev"}',
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'buyer@example.com',
    crypt('password123', gen_salt('bf')),
    now(),
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    0,
    '{"provider":"email","providers":["email"]}',
    '{"display_name":"buyer.dev"}',
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000003',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'admin@example.com',
    crypt('password123', gen_salt('bf')),
    now(),
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    0,
    '{"provider":"email","providers":["email"]}',
    '{"display_name":"admin"}',
    now(),
    now()
  )
on conflict (id) do nothing;

insert into auth.identities (
  provider_id,
  user_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at
)
select
  id::text,
  id,
  jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true, 'phone_verified', false),
  'email',
  now(),
  now(),
  now()
from auth.users
where email in ('seller@example.com', 'buyer@example.com', 'admin@example.com')
on conflict (provider_id, provider) do nothing;

insert into user_profiles (
  id,
  email,
  display_name,
  github_username,
  role,
  bio,
  website_url
)
values
  (
    '00000000-0000-0000-0000-000000000001',
    'seller@example.com',
    'minho.dev',
    'minho-dev',
    'USER',
    '결제와 SaaS 스타터를 만드는 개발자',
    'https://example.com/minho'
  ),
  (
    '00000000-0000-0000-0000-000000000002',
    'buyer@example.com',
    'buyer.dev',
    'buyer-dev',
    'USER',
    'MVP를 빠르게 실험하는 구매자',
    null
  ),
  (
    '00000000-0000-0000-0000-000000000003',
    'admin@example.com',
    'admin',
    'codeswap-admin',
    'ADMIN',
    'CodeSwap 운영자',
    null
  )
on conflict (id) do nothing;

insert into listings (
  id,
  seller_id,
  type,
  status,
  title,
  slug,
  short_description,
  description_md,
  price_krw,
  demo_url,
  estimated_setup_minutes,
  estimated_monthly_cost_min_krw,
  estimated_monthly_cost_max_krw,
  difficulty,
  launch_pack_score,
  submitted_at,
  approved_at
)
values (
  '10000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000001',
  'CODE_PACK',
  'ACTIVE',
  'TossPayments 멤버십 스타터',
  'toss-membership-starter',
  'API 키만 교체하면 유료 멤버십 결제와 권한 체크를 테스트할 수 있는 Next.js 스타터입니다.',
  '## 무엇을 만들 수 있나요?\n\nTossPayments 결제와 멤버십 권한 체크를 빠르게 검증할 수 있습니다.\n\n## 구매 후 진행 순서\n\n환경 변수를 채우고 로컬 실행 명령어를 실행합니다.',
  29000,
  'https://example.com/demo/toss-membership',
  20,
  0,
  15000,
  'BEGINNER',
  7,
  now(),
  now()
)
on conflict (id) do nothing;

insert into listing_tech_tags (listing_id, tag, category)
values
  ('10000000-0000-0000-0000-000000000001', 'Next.js', 'frontend'),
  ('10000000-0000-0000-0000-000000000001', 'Supabase', 'db'),
  ('10000000-0000-0000-0000-000000000001', 'TossPayments', 'api')
on conflict (listing_id, tag) do nothing;

insert into listing_env_vars (
  listing_id,
  key,
  description,
  service_name,
  sort_order
)
values
  (
    '10000000-0000-0000-0000-000000000001',
    'TOSS_CLIENT_KEY',
    '브라우저 결제 위젯 초기화',
    'TossPayments',
    1
  ),
  (
    '10000000-0000-0000-0000-000000000001',
    'TOSS_SECRET_KEY',
    '결제 승인 API 호출',
    'TossPayments',
    2
  ),
  (
    '10000000-0000-0000-0000-000000000001',
    'NEXT_PUBLIC_SUPABASE_URL',
    'Supabase 프로젝트 연결',
    'Supabase',
    3
  )
on conflict (listing_id, key) do nothing;

insert into listing_assets (
  id,
  listing_id,
  asset_type,
  visibility,
  storage_key,
  file_name,
  content_type,
  size_bytes,
  sort_order
)
values
  (
    '20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001',
    'SCREENSHOT',
    'PUBLIC_SAMPLE',
    'listings/10000000-0000-0000-0000-000000000001/public/screenshots/20000000-0000-0000-0000-000000000001.png',
    'checkout-preview.png',
    'image/png',
    240000,
    1
  ),
  (
    '20000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000001',
    'SOURCE_ZIP',
    'PURCHASED_ONLY',
    'listings/10000000-0000-0000-0000-000000000001/private/source/20000000-0000-0000-0000-000000000002.zip',
    'toss-membership-starter.zip',
    'application/zip',
    1840000,
    2
  ),
  (
    '20000000-0000-0000-0000-000000000003',
    '10000000-0000-0000-0000-000000000001',
    'README',
    'PURCHASED_ONLY',
    'listings/10000000-0000-0000-0000-000000000001/private/readme/20000000-0000-0000-0000-000000000003-readme.md',
    'README.md',
    'text/markdown',
    320,
    3
  ),
  (
    '20000000-0000-0000-0000-000000000004',
    '10000000-0000-0000-0000-000000000001',
    'SETUP_GUIDE',
    'PURCHASED_ONLY',
    'listings/10000000-0000-0000-0000-000000000001/private/setup-guide/20000000-0000-0000-0000-000000000004-setup-guide.md',
    'SETUP_GUIDE.md',
    'text/markdown',
    260,
    4
  ),
  (
    '20000000-0000-0000-0000-000000000005',
    '10000000-0000-0000-0000-000000000001',
    'ENV_EXAMPLE',
    'PURCHASED_ONLY',
    'listings/10000000-0000-0000-0000-000000000001/private/env-example/20000000-0000-0000-0000-000000000005-.env.example',
    '.env.example',
    'text/plain',
    128,
    5
  )
on conflict (id) do nothing;

insert into listing_launch_checks (
  listing_id,
  has_readme,
  has_env_example,
  has_run_command,
  has_setup_guide,
  has_demo,
  has_screenshot,
  has_api_list,
  has_estimated_cost,
  admin_checked,
  last_checked_at
)
values (
  '10000000-0000-0000-0000-000000000001',
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  false,
  true,
  now()
)
on conflict (listing_id) do nothing;

insert into orders (
  id,
  listing_id,
  buyer_id,
  seller_id,
  amount_krw,
  provider_order_id,
  payment_key,
  payment_method,
  payment_status,
  paid_at,
  delivered_at
)
values (
  '30000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000002',
  '00000000-0000-0000-0000-000000000001',
  29000,
  'seed-order-toss-membership-starter',
  'seed-payment-key',
  'CARD',
  'DELIVERED',
  now() - interval '2 days',
  now() - interval '2 days' + interval '1 minute'
)
on conflict (id) do nothing;

insert into library_items (
  id,
  order_id,
  buyer_id,
  listing_id,
  access_granted_at
)
values (
  '30000000-0000-0000-0000-000000000101',
  '30000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000002',
  '10000000-0000-0000-0000-000000000001',
  now() - interval '2 days' + interval '1 minute'
)
on conflict (id) do nothing;

insert into listing_reviews (
  id,
  listing_id,
  buyer_id,
  rating,
  title,
  body,
  setup_success,
  is_verified_purchase,
  created_at
)
values
  (
    '50000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000002',
    5.0,
    '결제 플로우 검증 시간을 크게 줄였습니다',
    'README 순서대로 설정하니 TossPayments 위젯과 권한 체크를 바로 확인할 수 있었습니다.',
    true,
    true,
    now() - interval '3 days'
  ),
  (
    '50000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000002',
    4.5,
    '환경 변수 설명이 명확합니다',
    'Supabase와 TossPayments 키를 어디에 넣어야 하는지 명확해서 PoC에 바로 붙였습니다.',
    true,
    true,
    now() - interval '8 days'
  )
on conflict (id) do nothing;

insert into seller_inquiries (
  id,
  listing_id,
  seller_id,
  listing_title,
  seller_name,
  order_id,
  contact_email,
  message,
  status,
  seller_note,
  seller_note_updated_at,
  notification_status,
  created_at
)
values (
  '60000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000001',
  'TossPayments 멤버십 스타터',
  'minho.dev',
  null,
  'buyer@example.com',
  '구매 전 TossPayments 테스트 계정 준비 범위를 확인하고 싶습니다.',
  'OPEN',
  '테스트 계정 준비 범위 확인 후 회신 예정',
  now() - interval '10 minutes',
  'PENDING',
  now() - interval '20 minutes'
)
on conflict (id) do nothing;
