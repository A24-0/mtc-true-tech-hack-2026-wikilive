create table page_templates (
    id uuid not null default gen_random_uuid(),
    name text not null,
    description text null,
    snapshot_data jsonb not null,
    created_by uuid not null,
    updated_by uuid null,
    is_active boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint pk_page_templates primary key (id),
    constraint fk_page_templates_created_by
        foreign key (created_by)
        references users (id)
        on delete restrict,
    constraint fk_page_templates_updated_by
        foreign key (updated_by)
        references users (id)
        on delete restrict,
    constraint ck_page_templates_snapshot_data_is_object
        check (jsonb_typeof(snapshot_data) = 'object')
);

create index idx_page_templates_created_by
    on page_templates (created_by);

create index idx_page_templates_updated_by
    on page_templates (updated_by)
    where updated_by is not null;

create index idx_page_templates_is_active_name
    on page_templates (is_active, name);
