create table page_links (
    id uuid not null default gen_random_uuid(),
    source_page_id uuid not null,
    target_page_id uuid not null,
    source_block_id uuid null,
    anchor_text text null,
    created_by uuid not null,
    created_at timestamptz not null default now(),

    constraint pk_page_links primary key (id),
    constraint fk_page_links_source_page
        foreign key (source_page_id)
        references pages (id)
        on delete cascade,
    constraint fk_page_links_target_page
        foreign key (target_page_id)
        references pages (id)
        on delete cascade,
    constraint fk_page_links_source_block
        foreign key (source_block_id)
        references blocks (id)
        on delete cascade,
    constraint fk_page_links_source_block_same_page
        foreign key (source_page_id, source_block_id)
        references blocks (page_id, id)
        on delete cascade,
    constraint fk_page_links_created_by
        foreign key (created_by)
        references users (id)
        on delete restrict,
    constraint ck_page_links_no_self_link
        check (source_page_id <> target_page_id)
);

create index idx_page_links_source_page_id_created_at_desc
    on page_links (source_page_id, created_at desc);

create index idx_page_links_target_page_id_created_at_desc
    on page_links (target_page_id, created_at desc);

create index idx_page_links_source_block_id
    on page_links (source_block_id)
    where source_block_id is not null;

create unique index ux_page_links_page_level
    on page_links (source_page_id, target_page_id)
    where source_block_id is null and anchor_text is null;

create unique index ux_page_links_page_anchor
    on page_links (source_page_id, target_page_id, anchor_text)
    where source_block_id is null and anchor_text is not null;

create unique index ux_page_links_block_level
    on page_links (source_page_id, target_page_id, source_block_id)
    where source_block_id is not null and anchor_text is null;

create unique index ux_page_links_block_anchor
    on page_links (source_page_id, target_page_id, source_block_id, anchor_text)
    where source_block_id is not null and anchor_text is not null;
