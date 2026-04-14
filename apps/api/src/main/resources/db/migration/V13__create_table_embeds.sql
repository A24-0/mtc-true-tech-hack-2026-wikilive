create table table_embeds (
    id uuid not null default gen_random_uuid(),
    block_id uuid not null,
    external_table_id text not null,
    external_table_name text null,
    sync_status text not null default 'active',
    last_synced_at timestamptz null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint pk_table_embeds primary key (id),
    constraint uq_table_embeds_block_id unique (block_id),
    constraint fk_table_embeds_block
        foreign key (block_id)
        references blocks (id)
        on delete cascade,
    constraint ck_table_embeds_external_table_id_not_blank
        check (btrim(external_table_id) <> ''),
    constraint ck_table_embeds_sync_status_not_blank
        check (btrim(sync_status) <> '')
);

create index idx_table_embeds_external_table_id
    on table_embeds (external_table_id);

create index idx_table_embeds_sync_status_updated_at_desc
    on table_embeds (sync_status, updated_at desc);

create index idx_table_embeds_last_synced_at_desc
    on table_embeds (last_synced_at desc)
    where last_synced_at is not null;

create trigger trg_table_embeds_set_updated_at
before update on table_embeds
for each row
execute function set_updated_at();
