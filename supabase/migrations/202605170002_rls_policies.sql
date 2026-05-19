create function current_user_role()
returns user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from user_profiles where id = auth.uid()
$$;

create function is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(current_user_role() = 'ADMIN', false)
$$;

create function owns_listing(target_listing_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from listings
    where id = target_listing_id
      and seller_id = auth.uid()
  )
$$;

create function can_view_listing(target_listing_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from listings
    where id = target_listing_id
      and (
        status = 'ACTIVE'
        or seller_id = auth.uid()
        or is_admin()
      )
  )
$$;

create function has_purchased_listing(target_listing_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from library_items
    where listing_id = target_listing_id
      and buyer_id = auth.uid()
  )
$$;

create policy "users can view own profile or admins can view profiles"
on user_profiles for select
using (id = auth.uid() or is_admin());

create policy "users can create own profile"
on user_profiles for insert
with check (id = auth.uid());

create policy "users can update own profile or admins can update profiles"
on user_profiles for update
using (id = auth.uid() or is_admin())
with check (id = auth.uid() or is_admin());

create policy "admins can delete profiles"
on user_profiles for delete
using (is_admin());

create policy "public can view active listings"
on listings for select
using (status = 'ACTIVE' or seller_id = auth.uid() or is_admin());

create policy "sellers can create own listings"
on listings for insert
with check (seller_id = auth.uid() or is_admin());

create policy "sellers can update own listings or admins can update listings"
on listings for update
using (seller_id = auth.uid() or is_admin())
with check (seller_id = auth.uid() or is_admin());

create policy "sellers can delete draft listings or admins can delete listings"
on listings for delete
using (
  is_admin()
  or (seller_id = auth.uid() and status in ('DRAFT', 'NEEDS_CHANGES'))
);

create policy "viewable listing tags are readable"
on listing_tech_tags for select
using (can_view_listing(listing_id));

create policy "sellers can manage listing tags"
on listing_tech_tags for all
using (owns_listing(listing_id) or is_admin())
with check (owns_listing(listing_id) or is_admin());

create policy "viewable listing env vars are readable"
on listing_env_vars for select
using (can_view_listing(listing_id));

create policy "sellers can manage listing env vars"
on listing_env_vars for all
using (owns_listing(listing_id) or is_admin())
with check (owns_listing(listing_id) or is_admin());

create policy "listing assets are readable by visibility and access"
on listing_assets for select
using (
  is_admin()
  or owns_listing(listing_id)
  or (
    visibility = 'PUBLIC_SAMPLE'
    and can_view_listing(listing_id)
  )
  or (
    visibility = 'PURCHASED_ONLY'
    and has_purchased_listing(listing_id)
  )
);

create policy "sellers can manage listing assets"
on listing_assets for all
using (owns_listing(listing_id) or is_admin())
with check (owns_listing(listing_id) or is_admin());

create policy "viewable launch checks are readable"
on listing_launch_checks for select
using (can_view_listing(listing_id));

create policy "sellers can manage launch checks"
on listing_launch_checks for all
using (owns_listing(listing_id) or is_admin())
with check (owns_listing(listing_id) or is_admin());

create policy "buyers sellers and admins can view orders"
on orders for select
using (
  buyer_id = auth.uid()
  or seller_id = auth.uid()
  or is_admin()
);

create policy "buyers can create pending orders for active listings"
on orders for insert
with check (
  buyer_id = auth.uid()
  and payment_status = 'PENDING'
  and buyer_id <> seller_id
  and exists (
    select 1
    from listings
    where id = listing_id
      and seller_id = orders.seller_id
      and status = 'ACTIVE'
  )
);

create policy "admins can update orders"
on orders for update
using (is_admin())
with check (is_admin());

create policy "admins can delete orders"
on orders for delete
using (is_admin());

create policy "buyers sellers and admins can view library items"
on library_items for select
using (
  buyer_id = auth.uid()
  or owns_listing(listing_id)
  or is_admin()
);

create policy "admins can manage library items"
on library_items for all
using (is_admin())
with check (is_admin());

create policy "active listing reviews are publicly readable"
on listing_reviews for select
using (can_view_listing(listing_id) and is_hidden = false);

create policy "buyers can create reviews for own delivered orders"
on listing_reviews for insert
with check (
  buyer_id = auth.uid()
  and exists (
    select 1
    from orders
    where id = order_id
      and listing_id = listing_reviews.listing_id
      and buyer_id = listing_reviews.buyer_id
      and payment_status in ('DELIVERED', 'REFUND_REQUESTED')
  )
);

create policy "buyers can update own reviews"
on listing_reviews for update
using (buyer_id = auth.uid() or is_admin())
with check (buyer_id = auth.uid() or is_admin());

create policy "admins can delete listing reviews"
on listing_reviews for delete
using (is_admin());

create policy "buyers sellers and admins can view refund requests"
on refund_requests for select
using (
  buyer_id = auth.uid()
  or seller_id = auth.uid()
  or is_admin()
);

create policy "buyers can create refund requests for own delivered orders"
on refund_requests for insert
with check (
  buyer_id = auth.uid()
  and buyer_id <> seller_id
  and exists (
    select 1
    from orders
    where id = order_id
      and listing_id = refund_requests.listing_id
      and buyer_id = refund_requests.buyer_id
      and seller_id = refund_requests.seller_id
      and payment_status = 'DELIVERED'
  )
);

create policy "admins can update refund requests"
on refund_requests for update
using (is_admin())
with check (is_admin());

create policy "admins can delete refund requests"
on refund_requests for delete
using (is_admin());

create policy "listing review events are visible to sellers and admins"
on listing_review_events for select
using (owns_listing(listing_id) or is_admin());

create policy "admins can create listing review events"
on listing_review_events for insert
with check (is_admin());

create policy "admins can update listing review events"
on listing_review_events for update
using (is_admin())
with check (is_admin());

create policy "admins can delete listing review events"
on listing_review_events for delete
using (is_admin());

create policy "admins can manage notification events"
on notification_events for all
using (is_admin())
with check (is_admin());

create policy "seller inquiries are visible to owners and admins"
on seller_inquiries for select
using (
  is_admin()
  or seller_id = auth.uid()
  or owns_listing(listing_id)
);

create policy "admins can create seller inquiries"
on seller_inquiries for insert
with check (is_admin());

create policy "sellers can update own seller inquiries"
on seller_inquiries for update
using (
  is_admin()
  or seller_id = auth.uid()
  or owns_listing(listing_id)
)
with check (
  is_admin()
  or seller_id = auth.uid()
  or owns_listing(listing_id)
);

create policy "admins can delete seller inquiries"
on seller_inquiries for delete
using (is_admin());
