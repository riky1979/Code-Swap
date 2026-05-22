create extension if not exists pgcrypto;

create type user_role as enum ('USER', 'ADMIN');
create type listing_type as enum ('CODE_PACK', 'MVP_PACK');
create type listing_status as enum (
  'DRAFT',
  'PENDING',
  'NEEDS_CHANGES',
  'ACTIVE',
  'PAUSED',
  'ARCHIVED'
);
create type sale_mode as enum ('MULTI_LICENSE', 'EXCLUSIVE_TRANSFER');
create type asset_type as enum (
  'SOURCE_ZIP',
  'README',
  'SETUP_GUIDE',
  'ENV_EXAMPLE',
  'SCREENSHOT',
  'DOC_SAMPLE',
  'OTHER'
);
create type asset_visibility as enum (
  'PUBLIC_SAMPLE',
  'PURCHASED_ONLY',
  'SELLER_ONLY'
);
create type payment_status as enum (
  'PENDING',
  'PAID',
  'DELIVERED',
  'REFUND_REQUESTED',
  'REFUNDED',
  'CANCELLED'
);
create type refund_status as enum (
  'REQUESTED',
  'REVIEWING',
  'APPROVED',
  'REJECTED',
  'REFUNDED'
);

create function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null,
  github_username text unique,
  avatar_url text,
  role user_role not null default 'USER',
  bio text,
  website_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references user_profiles(id) on delete restrict,
  type listing_type not null,
  status listing_status not null default 'DRAFT',
  sale_mode sale_mode not null default 'MULTI_LICENSE',
  title text not null,
  slug text not null unique,
  short_description text not null,
  description_md text not null,
  price_krw integer not null default 0,
  demo_url text,
  repository_url text,
  estimated_setup_minutes integer,
  estimated_monthly_cost_min_krw integer,
  estimated_monthly_cost_max_krw integer,
  difficulty text,
  launch_pack_score integer not null default 0,
  license_summary text not null default '개인/상업적 사용 가능 · 수정 가능 · 외주/클라이언트 프로젝트 사용 가능 · 재판매 금지',
  refund_summary text not null default '문서대로 실행했는데 핵심 기능이 동작하지 않는 경우, 구매 후 24시간 이내 환불 검토를 요청할 수 있습니다. 상품 설명 불일치, 필수 파일 누락, 자료 접근 장애, 권리 문제는 24시간 이후에도 운영자가 검토할 수 있습니다.',
  revision_of_listing_id uuid references listings(id) on delete set null,
  submitted_at timestamptz,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint listings_price_krw_check check (price_krw >= 0),
  constraint listings_launch_pack_score_check check (
    launch_pack_score between 0 and 8
  ),
  constraint listings_estimated_setup_minutes_check check (
    estimated_setup_minutes is null or estimated_setup_minutes >= 1
  ),
  constraint listings_estimated_monthly_cost_min_check check (
    estimated_monthly_cost_min_krw is null or estimated_monthly_cost_min_krw >= 0
  ),
  constraint listings_estimated_monthly_cost_max_check check (
    estimated_monthly_cost_max_krw is null or estimated_monthly_cost_max_krw >= 0
  ),
  constraint listings_estimated_monthly_cost_range_check check (
    estimated_monthly_cost_min_krw is null
    or estimated_monthly_cost_max_krw is null
    or estimated_monthly_cost_max_krw >= estimated_monthly_cost_min_krw
  ),
  constraint listings_difficulty_check check (
    difficulty is null
    or difficulty in ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')
  )
);

create table listing_tech_tags (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  tag text not null,
  category text,
  created_at timestamptz not null default now(),
  constraint listing_tech_tags_unique unique (listing_id, tag)
);

create table listing_env_vars (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  key text not null,
  description text,
  service_name text,
  is_required boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint listing_env_vars_unique unique (listing_id, key),
  constraint listing_env_vars_key_format check (key ~ '^[A-Z][A-Z0-9_]*$')
);

create table listing_assets (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  asset_type asset_type not null,
  visibility asset_visibility not null,
  storage_key text not null,
  file_name text not null,
  content_type text,
  size_bytes bigint,
  checksum_sha256 text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint listing_assets_size_bytes_check check (
    size_bytes is null or size_bytes >= 0
  ),
  constraint listing_assets_source_zip_visibility_check check (
    asset_type <> 'SOURCE_ZIP' or visibility = 'PURCHASED_ONLY'
  )
);

create table listing_launch_checks (
  listing_id uuid primary key references listings(id) on delete cascade,
  has_readme boolean not null default false,
  has_env_example boolean not null default false,
  has_run_command boolean not null default false,
  has_setup_guide boolean not null default false,
  has_demo boolean not null default false,
  has_screenshot boolean not null default false,
  has_api_list boolean not null default false,
  has_estimated_cost boolean not null default false,
  admin_checked boolean not null default false,
  last_checked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete restrict,
  buyer_id uuid not null references user_profiles(id) on delete restrict,
  seller_id uuid not null references user_profiles(id) on delete restrict,
  amount_krw integer not null,
  payment_provider text not null default 'TOSS_PAYMENTS',
  provider_order_id text not null unique,
  payment_key text,
  payment_method text,
  payment_status payment_status not null default 'PENDING',
  paid_at timestamptz,
  delivered_at timestamptz,
  refund_requested_at timestamptz,
  refunded_at timestamptz,
  cancelled_at timestamptz,
  provider_payload jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_amount_krw_check check (amount_krw >= 0),
  constraint orders_buyer_seller_check check (buyer_id <> seller_id)
);

create table library_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references orders(id) on delete cascade,
  buyer_id uuid not null references user_profiles(id) on delete cascade,
  listing_id uuid not null references listings(id) on delete restrict,
  access_granted_at timestamptz not null default now(),
  last_accessed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint library_items_unique unique (buyer_id, listing_id, order_id)
);

create table listing_reviews (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  order_id uuid references orders(id) on delete set null,
  buyer_id uuid not null references user_profiles(id) on delete restrict,
  rating numeric(2, 1) not null,
  title text not null,
  body text not null,
  setup_success boolean not null default true,
  is_verified_purchase boolean not null default true,
  is_hidden boolean not null default false,
  hidden_reason text,
  hidden_at timestamptz,
  hidden_by uuid references user_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint listing_reviews_rating_check check (rating >= 1 and rating <= 5),
  constraint listing_reviews_title_length_check check (char_length(title) between 3 and 120),
  constraint listing_reviews_body_length_check check (char_length(body) between 10 and 1000),
  constraint listing_reviews_unique_order unique (order_id)
);

create table refund_requests (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete restrict,
  listing_id uuid not null references listings(id) on delete restrict,
  buyer_id uuid not null references user_profiles(id) on delete restrict,
  seller_id uuid not null references user_profiles(id) on delete restrict,
  status refund_status not null default 'REQUESTED',
  reason_code text not null,
  description text not null,
  evidence_asset_id uuid references listing_assets(id) on delete set null,
  admin_note text,
  requested_at timestamptz not null default now(),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint refund_requests_buyer_seller_check check (buyer_id <> seller_id),
  constraint refund_requests_reason_code_check check (
    reason_code in (
      'CORE_FEATURE_NOT_WORKING',
      'DESCRIPTION_MISMATCH',
      'MISSING_FILE',
      'OTHER'
    )
  )
);

create table listing_review_events (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  admin_id uuid not null references user_profiles(id) on delete restrict,
  from_status listing_status,
  to_status listing_status not null,
  note text,
  created_at timestamptz not null default now()
);

create table notification_events (
  id uuid primary key default gen_random_uuid(),
  channel text not null default 'email',
  provider text not null default 'resend',
  type text not null,
  status text not null default 'PENDING',
  recipient text not null,
  subject text not null,
  payload jsonb not null default '{}'::jsonb,
  provider_message_id text,
  provider_error text,
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint notification_events_status_check check (
    status in ('PENDING', 'SENT', 'FAILED', 'DEAD')
  ),
  constraint notification_events_attempts_check check (attempts >= 0)
);

create table seller_inquiries (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references listings(id) on delete set null,
  seller_id uuid references user_profiles(id) on delete set null,
  listing_title text not null,
  seller_name text not null,
  order_id text,
  contact_email text,
  message text not null,
  status text not null default 'OPEN',
  resolved_at timestamptz,
  seller_note text,
  seller_note_updated_at timestamptz,
  notification_status text not null default 'PENDING',
  provider_error text,
  notification_provider_message_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint seller_inquiries_status_check check (status in ('OPEN', 'RESOLVED')),
  constraint seller_inquiries_notification_status_check check (
    notification_status in ('PENDING', 'SENT', 'FAILED', 'DEAD')
  ),
  constraint seller_inquiries_message_length_check check (char_length(message) between 10 and 1000),
  constraint seller_inquiries_seller_note_length_check check (
    seller_note is null or char_length(seller_note) <= 1000
  )
);

create index listings_status_idx on listings(status);
create index listings_type_idx on listings(type);
create index listings_seller_id_idx on listings(seller_id);
create index listings_price_krw_idx on listings(price_krw);
create index listings_created_at_idx on listings(created_at);
create index listings_launch_pack_score_idx on listings(launch_pack_score);
create index listings_slug_idx on listings(slug);
create index listings_revision_of_listing_id_idx on listings(revision_of_listing_id);

create index listing_tech_tags_tag_idx on listing_tech_tags(tag);
create index listing_tech_tags_category_idx on listing_tech_tags(category);
create index listing_tech_tags_tag_listing_id_idx on listing_tech_tags(tag, listing_id);

create index listing_env_vars_listing_id_idx on listing_env_vars(listing_id);
create index listing_assets_listing_id_idx on listing_assets(listing_id);
create index listing_assets_listing_id_visibility_idx on listing_assets(listing_id, visibility);
create index listing_assets_asset_type_idx on listing_assets(asset_type);

create index orders_buyer_id_idx on orders(buyer_id);
create index orders_seller_id_idx on orders(seller_id);
create index orders_listing_id_idx on orders(listing_id);
create index orders_payment_status_idx on orders(payment_status);
create index orders_provider_order_id_idx on orders(provider_order_id);
create index orders_created_at_idx on orders(created_at);

create index library_items_buyer_id_idx on library_items(buyer_id);
create index library_items_listing_id_idx on library_items(listing_id);

create index listing_reviews_listing_id_created_at_idx
  on listing_reviews(listing_id, created_at desc);
create index listing_reviews_buyer_id_idx on listing_reviews(buyer_id);

create index refund_requests_order_id_idx on refund_requests(order_id);
create index refund_requests_buyer_id_idx on refund_requests(buyer_id);
create index refund_requests_seller_id_idx on refund_requests(seller_id);
create index refund_requests_status_idx on refund_requests(status);
create unique index refund_requests_open_order_idx
  on refund_requests(order_id)
  where status in ('REQUESTED', 'REVIEWING');

create index listing_review_events_listing_id_idx on listing_review_events(listing_id);
create index listing_review_events_admin_id_idx on listing_review_events(admin_id);
create index notification_events_status_next_attempt_idx
  on notification_events(status, next_attempt_at);
create index seller_inquiries_seller_id_created_at_idx
  on seller_inquiries(seller_id, created_at desc);
create index seller_inquiries_listing_id_idx on seller_inquiries(listing_id);
create index seller_inquiries_status_idx on seller_inquiries(status);

create trigger user_profiles_set_updated_at
before update on user_profiles
for each row execute function set_updated_at();

create trigger listings_set_updated_at
before update on listings
for each row execute function set_updated_at();

create trigger listing_launch_checks_set_updated_at
before update on listing_launch_checks
for each row execute function set_updated_at();

create trigger orders_set_updated_at
before update on orders
for each row execute function set_updated_at();

create trigger listing_reviews_set_updated_at
before update on listing_reviews
for each row execute function set_updated_at();

create trigger refund_requests_set_updated_at
before update on refund_requests
for each row execute function set_updated_at();

create trigger notification_events_set_updated_at
before update on notification_events
for each row execute function set_updated_at();

create trigger seller_inquiries_set_updated_at
before update on seller_inquiries
for each row execute function set_updated_at();

alter table user_profiles enable row level security;
alter table listings enable row level security;
alter table listing_tech_tags enable row level security;
alter table listing_env_vars enable row level security;
alter table listing_assets enable row level security;
alter table listing_launch_checks enable row level security;
alter table orders enable row level security;
alter table library_items enable row level security;
alter table listing_reviews enable row level security;
alter table refund_requests enable row level security;
alter table listing_review_events enable row level security;
alter table notification_events enable row level security;
alter table seller_inquiries enable row level security;
