-- Allow a customer to accept exactly one valid quote on their own sourcing request.
create or replace function public.accept_sourcing_quote(p_quote_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer_id uuid;
  v_request_id uuid;
  v_request_status text;
  v_quote_status text;
  v_valid_until timestamptz;
begin
  if (select auth.uid()) is null then
    raise exception 'authentication_required';
  end if;

  select r.customer_id, r.id, r.status, q.status, q.valid_until
    into v_customer_id, v_request_id, v_request_status, v_quote_status, v_valid_until
  from public.sourcing_quotes q
  join public.sourcing_requests r on r.id = q.request_id
  where q.id = p_quote_id
  for update of r, q;

  if not found or v_customer_id <> (select auth.uid()) then
    raise exception 'quote_not_found';
  end if;

  if v_request_status not in ('submitted', 'reviewing', 'quoted')
     or v_quote_status <> 'quoted'
     or (v_valid_until is not null and v_valid_until <= now()) then
    raise exception 'quote_unavailable';
  end if;

  update public.sourcing_quotes
  set status = case when id = p_quote_id then 'accepted' else 'rejected' end
  where request_id = v_request_id and status = 'quoted';

  update public.sourcing_requests
  set status = 'accepted', updated_at = now()
  where id = v_request_id;

  return v_request_id;
end;
$$;

revoke all on function public.accept_sourcing_quote(uuid) from public, anon;
grant execute on function public.accept_sourcing_quote(uuid) to authenticated;

comment on function public.accept_sourcing_quote(uuid) is
  'Atomically accepts a valid quote only for the authenticated request owner and closes competing quotes.';
