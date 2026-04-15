create table page_versions (
    id uuid not null default gen_random_uuid(),
    page_id uuid not null,
    version_no bigint not null,
    snapshot_data jsonb not null,
    created_by uuid not null,
    restored_from_version_id uuid null,
    created_at timestamptz not null default now(),

    constraint pk_page_versions primary key (id),
    constraint uq_page_versions_page_id_version_no unique (page_id, version_no),
    constraint fk_page_versions_page
        foreign key (page_id)
        references pages (id)
        on delete cascade,
    constraint fk_page_versions_created_by
        foreign key (created_by)
        references users (id)
        on delete restrict,
    constraint fk_page_versions_restored_from_version
        foreign key (restored_from_version_id)
        references page_versions (id)
        on delete restrict,
    constraint ck_page_versions_version_no_positive
        check (version_no > 0),
    constraint ck_page_versions_snapshot_data_is_object
        check (jsonb_typeof(snapshot_data) = 'object')
);

create index idx_page_versions_page_id_created_at_desc
    on page_versions (page_id, created_at desc);

create index idx_page_versions_restored_from_version_id
    on page_versions (restored_from_version_id)
    where restored_from_version_id is not null;
