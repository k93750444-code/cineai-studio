-- Allow each signed-in user to update only their own generation job.
-- Required by the image/video status polling endpoints.
create policy "jobs own update"
on public.generation_jobs
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
