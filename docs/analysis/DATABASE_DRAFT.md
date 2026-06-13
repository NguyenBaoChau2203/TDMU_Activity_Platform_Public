# TDMU Activity Platform - Database Draft

## Purpose

This draft proposes an initial Supabase/PostgreSQL schema for the MVP and near-future phases. The schema should support public activity discovery first, then manual admin posting, assisted import, organization-managed posting, saved activities, registration, QR check-in, evidence, and notifications later.

The MVP should keep personal student data minimal. Row Level Security should be enabled before real users or private data are introduced.

## Core Tables

## profiles

Purpose:

- Store application profile data linked to Supabase Auth users.
- Support admin accounts in MVP and student/organization accounts later.

Important fields:

- `id uuid primary key references auth.users(id)`.
- `full_name text`.
- `email text`.
- `student_code text null`.
- `role text` with values such as `admin`, `student`, `organization_admin`.
- `faculty_id uuid null references faculties(id)`.
- `organization_id uuid null references organizations(id)`.
- `created_at timestamptz`.
- `updated_at timestamptz`.

Basic relationships:

- Many profiles can belong to one faculty.
- Organization admins may be linked to one organization.
- Activities can reference `profiles.id` for `created_by` and `approved_by`.

RLS notes:

- Users should read and update only their own profile by default.
- Admins can read profiles needed for management.
- Public users should not read private profile records.

## faculties

Purpose:

- Store faculties, institutes, or academic units used for filtering and organization grouping.

Important fields:

- `id uuid primary key`.
- `name text not null`.
- `slug text unique not null`.
- `description text null`.
- `status text` such as `active` or `inactive`.
- `created_at timestamptz`.

Basic relationships:

- One faculty can have many organizations.
- Profiles can optionally belong to one faculty.

RLS notes:

- Public read can be allowed for active faculties.
- Only admins should create, update, or deactivate faculties.

## organizations

Purpose:

- Store activity organizers such as faculties, institutes, clubs, Youth Union units, and associations.

Important fields:

- `id uuid primary key`.
- `name text not null`.
- `slug text unique not null`.
- `type text` such as `faculty`, `institute`, `club`, `youth_union`, `association`, `other`.
- `faculty_id uuid null references faculties(id)`.
- `facebook_url text null`.
- `website_url text null`.
- `contact_email text null`.
- `logo_url text null`.
- `status text` such as `active`, `inactive`, `pending`.
- `created_at timestamptz`.
- `updated_at timestamptz`.

Basic relationships:

- One organization can create many activities.
- One organization can belong to one faculty/institute grouping.
- Profiles may be linked as organization admins later.

RLS notes:

- Public read can be allowed for active organizations.
- Admins can manage all organizations.
- Organization admins can update only their own organization later.

## activity_categories

Purpose:

- Store the main category for each activity.

Important fields:

- `id uuid primary key`.
- `name text not null`.
- `slug text unique not null`.
- `description text null`.
- `sort_order integer`.
- `status text` such as `active` or `inactive`.

Basic relationships:

- One category can be assigned to many activities.

RLS notes:

- Public read can be allowed for active categories.
- Only admins should create or update categories.

## activities

Purpose:

- Store student activity/event records for the public feed and admin workflow.

Important fields:

- `id uuid primary key`.
- `title text not null`.
- `slug text unique not null`.
- `summary text null`.
- `description text`.
- `organization_id uuid not null references organizations(id)`.
- `category_id uuid null references activity_categories(id)`.
- `start_time timestamptz not null`.
- `end_time timestamptz null`.
- `registration_deadline timestamptz null`.
- `location text null`.
- `mode text` such as `online`, `offline`, `hybrid`.
- `registration_url text null`.
- `source_url text null`.
- `poster_url text null`.
- `status text` with values `draft`, `pending`, `published`, `expired`.
- `created_by uuid null references profiles(id)`.
- `approved_by uuid null references profiles(id)`.
- `published_at timestamptz null`.
- `created_at timestamptz`.
- `updated_at timestamptz`.

Basic relationships:

- Each activity belongs to one organization.
- Each activity may belong to one category.
- Each activity can have many tags through `activity_tag_map`.
- Each activity can have many saved records later.
- Each activity can be linked to source import records.

RLS notes:

- Public users can read only `published` activities.
- Admins can read and write all activities.
- Organization admins can create and update activities for their organization later, likely with `pending` status before publication.
- Never expose drafts publicly.

## activity_tags

Purpose:

- Store flexible labels such as volunteer, seminar, sport, culture, academic, deadline-soon, or source/review related.

Important fields:

- `id uuid primary key`.
- `name text not null`.
- `slug text unique not null`.
- `status text` such as `active` or `inactive`.

Basic relationships:

- Many activities can have many tags through `activity_tag_map`.

RLS notes:

- Public read can be allowed for active tags.
- Admins manage tags.

## activity_tag_map

Purpose:

- Join table between activities and tags.

Important fields:

- `activity_id uuid references activities(id) on delete cascade`.
- `tag_id uuid references activity_tags(id) on delete cascade`.
- `created_at timestamptz`.
- Primary key on `(activity_id, tag_id)`.

Basic relationships:

- Many-to-many relationship between activities and activity tags.

RLS notes:

- Public read should be allowed only when the related activity is published.
- Admins can manage all mappings.
- Organization admins can manage mappings for their own activities later.

## saved_activities

Purpose:

- Store activities saved by students for later viewing.
- This is future-facing but included early because the relationship is simple.

Important fields:

- `id uuid primary key`.
- `user_id uuid references profiles(id) on delete cascade`.
- `activity_id uuid references activities(id) on delete cascade`.
- `created_at timestamptz`.
- Unique constraint on `(user_id, activity_id)`.

Basic relationships:

- One profile can save many activities.
- One activity can be saved by many profiles.

RLS notes:

- Users can read, create, and delete only their own saved activities.
- Admins may need aggregate counts but not necessarily full personal saved lists.

## source_imports

Purpose:

- Track manually pasted content, source URLs, parsed suggestions, and human review status.
- Supports Phase 3 assisted import without making crawlers part of the MVP.

Important fields:

- `id uuid primary key`.
- `source_type text` such as `manual`, `facebook_post`, `website`, `google_form`, `other`.
- `source_url text null`.
- `raw_text text null`.
- `parsed_json jsonb null`.
- `activity_id uuid null references activities(id)`.
- `status text` such as `draft`, `parsed`, `reviewed`, `converted`, `rejected`.
- `reviewed_by uuid null references profiles(id)`.
- `created_by uuid null references profiles(id)`.
- `created_at timestamptz`.
- `reviewed_at timestamptz null`.

Basic relationships:

- A source import may produce one activity.
- Admins can review and convert source imports into draft or pending activities.

RLS notes:

- Public users should not read source imports.
- Admins can manage all imports.
- Organization admins may create and read their own imports later.
- Raw imported text may include personal data, so it should be protected.

## Future Tables

These tables should not be built in MVP 1 unless the active spec requires them.

## registrations (future)

Purpose:

- Store student registrations for activities when the platform supports direct registration.

Important fields:

- `id uuid primary key`.
- `activity_id uuid references activities(id)`.
- `user_id uuid references profiles(id)`.
- `status text` such as `registered`, `cancelled`, `checked_in`, `absent`.
- `registered_at timestamptz`.
- `cancelled_at timestamptz null`.

Basic relationships:

- One user can register for many activities.
- One activity can have many registrations.

RLS notes:

- Students can read and manage their own registrations within allowed deadlines.
- Organization admins can read registrations for their own activities.
- Admins can read all registrations.

## checkins (future)

Purpose:

- Store QR or manual check-in records.

Important fields:

- `id uuid primary key`.
- `activity_id uuid references activities(id)`.
- `user_id uuid references profiles(id)`.
- `registration_id uuid null references registrations(id)`.
- `checkin_time timestamptz`.
- `method text` such as `qr`, `manual`, `imported`.
- `verified_by uuid null references profiles(id)`.

Basic relationships:

- A check-in belongs to one activity and one user.
- It may link to a registration.

RLS notes:

- Students can read their own check-ins.
- Organization admins can manage check-ins for their own activities.
- Admins can audit all check-ins.

## evidence_files (future)

Purpose:

- Store student-uploaded evidence files linked to activities.

Important fields:

- `id uuid primary key`.
- `user_id uuid references profiles(id)`.
- `activity_id uuid references activities(id)`.
- `file_url text not null`.
- `storage_path text not null`.
- `note text null`.
- `status text` such as `uploaded`, `review_pending`, `accepted`, `rejected`.
- `uploaded_at timestamptz`.
- `reviewed_by uuid null references profiles(id)`.
- `reviewed_at timestamptz null`.

Basic relationships:

- One user can upload many evidence files.
- One activity can have many evidence files.

RLS notes:

- Evidence is private student data.
- Students can read and manage their own evidence.
- Organization/admin review access must be explicit.
- Storage bucket policies must match table policies.

## notifications (future)

Purpose:

- Store in-app notification records for reminders, deadline changes, or activity updates.

Important fields:

- `id uuid primary key`.
- `user_id uuid references profiles(id)`.
- `activity_id uuid null references activities(id)`.
- `type text`.
- `title text`.
- `body text`.
- `read_at timestamptz null`.
- `created_at timestamptz`.

Basic relationships:

- One user can receive many notifications.
- Notifications may relate to an activity.

RLS notes:

- Users can read only their own notifications.
- Admins should not casually inspect personal notification contents unless needed for support.

## Initial Schema Recommendation

Build only the core public-feed and admin-posting tables first:

- `profiles`.
- `faculties`.
- `organizations`.
- `activity_categories`.
- `activities`.
- `activity_tags`.
- `activity_tag_map`.
- `source_imports` if Phase 3 is being prepared.
- `saved_activities` only when student accounts are introduced.

Keep future tables documented but unimplemented until their phases begin.
