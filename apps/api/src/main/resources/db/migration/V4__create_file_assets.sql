create table file_assets (
    id uuid not null default gen_random_uuid(),
    bucket_name text not null,
    object_key text not null,
    original_filename text not null,
    mime_type text not null,
    size_bytes bigint not null,
    checksum_sha256 text null,
    uploaded_by uuid not null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint pk_file_assets primary key (id),
    constraint uq_file_assets_bucket_object unique (bucket_name, object_key),
    constraint fk_file_assets_uploaded_by
        foreign key (uploaded_by)
        references users (id)
        on delete restrict,
    constraint ck_file_assets_size_bytes_nonnegative
        check (size_bytes >= 0)
);

create index idx_file_assets_uploaded_by_created_at
    on file_assets (uploaded_by, created_at desc);
