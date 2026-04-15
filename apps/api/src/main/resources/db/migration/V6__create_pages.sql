create table pages (
    id uuid not null default gen_random_uuid(),
    parent_page_id uuid null,
    created_from_template_id uuid null,
    title text not null,
    current_revision bigint not null default 0,
    last_autosaved_at timestamptz null,
    created_by uuid not null,
    updated_by uuid null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint pk_pages primary key (id),
    constraint fk_pages_parent
        foreign key (parent_page_id)
        references pages (id)
        on delete cascade,
    constraint fk_pages_created_from_template
        foreign key (created_from_template_id)
        references page_templates (id)
        on delete set null,
    constraint fk_pages_created_by
        foreign key (created_by)
        references users (id)
        on delete restrict,
    constraint fk_pages_updated_by
        foreign key (updated_by)
        references users (id)
        on delete restrict,
    constraint ck_pages_parent_not_self
        check (parent_page_id is null or parent_page_id <> id),
    constraint ck_pages_current_revision_nonnegative
        check (current_revision >= 0)
);

create index idx_pages_parent_page_id
    on pages (parent_page_id);

create index idx_pages_created_from_template_id
    on pages (created_from_template_id);

create index idx_pages_created_by
    on pages (created_by);

create index idx_pages_updated_at_desc
    on pages (updated_at desc);
