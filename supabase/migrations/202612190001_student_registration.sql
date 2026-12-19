-- This project was not introspected from the live Supabase database.
-- Stop rather than guessing at or changing an existing profiles schema.
do $$
begin
  if to_regclass('public.profiles') is not null then
    raise exception 'public.profiles already exists. Inspect its columns and policies, then adapt this migration additively before applying.';
  end if;
end
$$;

create sequence public.student_id_sequence;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  student_id text not null unique,
  full_name text not null check (length(trim(full_name)) between 1 and 150),
  guardian_name text not null check (length(trim(guardian_name)) between 1 and 150),
  mobile_number text not null unique check (mobile_number ~ '^[6-9][0-9]{9}$'),
  mobile_verified text not null default 'Not verified' check (mobile_verified = 'Not verified'),
  date_of_birth date not null,
  education_level text not null,
  category text not null check (category in ('General', 'BC', 'SC', 'ST', 'EWS', 'Minority', 'Prefer not to say')),
  course_class_trade text not null check (length(trim(course_class_trade)) between 1 and 150),
  year_semester text not null check (length(trim(year_semester)) between 1 and 80),
  district text not null check (district in (
    'Adilabad', 'Bhadradri Kothagudem', 'Hanumakonda', 'Hyderabad', 'Jagtial',
    'Jangaon', 'Jayashankar Bhupalpally', 'Jogulamba Gadwal', 'Kamareddy',
    'Karimnagar', 'Khammam', 'Kumuram Bheem Asifabad', 'Mahabubabad',
    'Mahabubnagar', 'Mancherial', 'Medak', 'Medchal-Malkajgiri', 'Mulugu',
    'Nagarkurnool', 'Nalgonda', 'Narayanpet', 'Nirmal', 'Nizamabad',
    'Peddapalli', 'Rajanna Sircilla', 'Rangareddy', 'Sangareddy', 'Siddipet',
    'Suryapet', 'Vikarabad', 'Wanaparthy', 'Warangal', 'Yadadri Bhuvanagiri'
  )),
  mandal text not null,
  institution_name text not null,
  institution_type text not null check (institution_type in (
    'School', 'Junior college', 'ITI', 'Polytechnic', 'Degree college',
    'Engineering college', 'Other'
  )),
  medium text not null check (medium in ('Telugu', 'English', 'Urdu')),
  photo_reference_id text,
  guardian_consent boolean not null default false,
  account_status text not null default 'active' check (account_status in ('active', 'pending', 'suspended')),
  google_sheets_sync_status text not null default 'pending' check (google_sheets_sync_status in ('pending', 'synced', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.assign_student_id()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  next_student_number bigint;
  padded_number text;
begin
  new.created_at := now();
  next_student_number := nextval('public.student_id_sequence');
  padded_number := case
    when length(next_student_number::text) < 6 then lpad(next_student_number::text, 6, '0')
    else next_student_number::text
  end;
  new.student_id := 'EBT-' || to_char(current_date, 'YYYY') || '-' || padded_number;
  new.mobile_number := regexp_replace(new.mobile_number, '[^0-9]', '', 'g');
  new.mobile_verified := 'Not verified';
  new.account_status := 'active';
  new.google_sheets_sync_status := 'pending';
  if new.date_of_birth > current_date then
    raise exception 'Date of birth cannot be in the future';
  end if;
  if new.date_of_birth > (current_date - interval '18 years')::date and not new.guardian_consent then
    raise exception 'Guardian consent is required for a student under 18';
  end if;
  return new;
end
$$;

create or replace function public.validate_student_profile()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  valid_course boolean;
begin
  if new.education_level not in (
    'School', 'Intermediate', 'ITI', 'Polytechnic', 'Diploma', 'Degree', 'B.Tech',
    'NEET preparation', 'JEE preparation', 'Other competitive examinations'
  ) then
    raise exception 'Invalid education category';
  end if;

  valid_course := case new.education_level
    when 'School' then new.course_class_trade = any(array['Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10 (SSC)'])
    when 'Intermediate' then new.course_class_trade = any(array['MPC', 'BiPC', 'CEC', 'MEC', 'HEC'])
    when 'ITI' then new.course_class_trade = any(array[
      'Mechanic Diesel', 'Electrician', 'Fitter', 'Electronics Mechanic',
      'Motor Vehicle Mechanic', 'Welder', 'COPA', 'Other recognized trade'
    ])
    when 'Polytechnic' then new.course_class_trade = any(array[
      'Computer Engineering', 'Electronics and Communication', 'Civil', 'Mechanical', 'Electrical'
    ])
    when 'Diploma' then new.course_class_trade = any(array[
      'Computer Engineering', 'Electronics and Communication', 'Civil', 'Mechanical', 'Other diploma'
    ])
    when 'Degree' then new.course_class_trade = any(array['B.Sc', 'B.Com', 'B.A', 'Other degree'])
    when 'B.Tech' then new.course_class_trade = any(array['CSE', 'ECE', 'EEE', 'Civil', 'Mechanical', 'Other branch'])
    when 'NEET preparation' then new.course_class_trade = 'NEET UG'
    when 'JEE preparation' then new.course_class_trade = any(array['JEE Main', 'JEE Advanced'])
    when 'Other competitive examinations' then new.course_class_trade = any(array[
      'TSPSC', 'TET/DSC', 'Police recruitment', 'Other examination'
    ])
    else false
  end;
  if not valid_course then
    raise exception 'Course does not match the selected education category';
  end if;
  if new.district not in (
    'Adilabad', 'Bhadradri Kothagudem', 'Hanumakonda', 'Hyderabad', 'Jagtial',
    'Jangaon', 'Jayashankar Bhupalpally', 'Jogulamba Gadwal', 'Kamareddy',
    'Karimnagar', 'Khammam', 'Kumuram Bheem Asifabad', 'Mahabubabad',
    'Mahabubnagar', 'Mancherial', 'Medak', 'Medchal-Malkajgiri', 'Mulugu',
    'Nagarkurnool', 'Nalgonda', 'Narayanpet', 'Nirmal', 'Nizamabad',
    'Peddapalli', 'Rajanna Sircilla', 'Rangareddy', 'Sangareddy', 'Siddipet',
    'Suryapet', 'Vikarabad', 'Wanaparthy', 'Warangal', 'Yadadri Bhuvanagiri'
  ) then
    raise exception 'Select a Telangana district';
  end if;
  return new;
end
$$;

create or replace function public.protect_student_profile()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() = old.id and (
    new.id is distinct from old.id
    or new.student_id is distinct from old.student_id
    or new.mobile_verified is distinct from old.mobile_verified
    or new.account_status is distinct from old.account_status
    or new.google_sheets_sync_status is distinct from old.google_sheets_sync_status
    or new.created_at is distinct from old.created_at
  ) then
    raise exception 'Protected profile fields cannot be changed by a student';
  end if;
  new.updated_at := now();
  return new;
end
$$;

create trigger profiles_assign_student_id
before insert on public.profiles
for each row execute function public.assign_student_id();

create trigger profiles_validate_student_data
before insert or update on public.profiles
for each row execute function public.validate_student_profile();

create trigger profiles_protect_student_fields
before update on public.profiles
for each row execute function public.protect_student_profile();

alter table public.profiles enable row level security;

create policy "Students can read their own profile"
on public.profiles for select
to authenticated
using ((select auth.uid()) = id);

create policy "Students can create their own profile"
on public.profiles for insert
to authenticated
with check ((select auth.uid()) = id);

create policy "Students can update permitted profile fields"
on public.profiles for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('student-photos', 'student-photos', false, 1572864, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = false,
    file_size_limit = 1572864,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

create policy "Students can upload their own private photo"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'student-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Students can read their own private photo"
on storage.objects for select
to authenticated
using (
  bucket_id = 'student-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Students can replace their own private photo"
on storage.objects for update
to authenticated
using (
  bucket_id = 'student-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'student-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Students can delete their own private photo"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'student-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
