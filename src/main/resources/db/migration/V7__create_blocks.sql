create table blocks (
    id uuid not null default gen_random_uuid(),
    page_id uuid not null,
    parent_block_id uuid null,
    block_type text not null,
    content jsonb not null default '{}'::jsonb,
    position numeric(20,10) not null,
    file_asset_id uuid null,
    created_by uuid not null,
    updated_by uuid null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint pk_blocks primary key (id),
    constraint uq_blocks_page_id_id unique (page_id, id),
    constraint fk_blocks_page
        foreign key (page_id)
        references pages (id)
        on delete cascade,
    constraint fk_blocks_parent_same_page
        foreign key (page_id, parent_block_id)
        references blocks (page_id, id)
        on delete cascade,
    constraint fk_blocks_file_asset
        foreign key (file_asset_id)
        references file_assets (id)
        on delete set null,
    constraint fk_blocks_created_by
        foreign key (created_by)
        references users (id)
        on delete restrict,
    constraint fk_blocks_updated_by
        foreign key (updated_by)
        references users (id)
        on delete restrict,
    constraint ck_blocks_parent_not_self
        check (parent_block_id is null or parent_block_id <> id),
    constraint ck_blocks_position_nonnegative
        check (position >= 0),
    constraint ck_blocks_content_is_object
        check (jsonb_typeof(content) = 'object')
);

create index idx_blocks_page_id
    on blocks (page_id);

create unique index ux_blocks_root_position
    on blocks (page_id, position)
    where parent_block_id is null;

create unique index ux_blocks_child_position
    on blocks (page_id, parent_block_id, position)
    where parent_block_id is not null;

create index idx_blocks_file_asset_id
    on blocks (file_asset_id)
    where file_asset_id is not null;
