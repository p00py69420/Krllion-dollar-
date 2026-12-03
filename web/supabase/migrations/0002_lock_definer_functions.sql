-- Visitors must not call SECURITY DEFINER helpers directly.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
drop policy "anyone reads active templates" on public.templates;
create policy "visitors read active templates" on public.templates for select to anon using (active);
create policy "signed-in read active templates" on public.templates for select to authenticated using (active or (select public.is_admin()));
