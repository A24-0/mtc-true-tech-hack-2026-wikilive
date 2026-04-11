create table users (
    id uuid not null default gen_random_uuid(),
    email citext not null,
    password_hash text not null,
    display_name text not null,
    is_active boolean not null default true,
    last_login_at timestamptz null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint pk_users primary key (id),
    constraint uq_users_email unique (email)
);
