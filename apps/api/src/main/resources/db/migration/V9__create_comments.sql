create table comments (
    id uuid not null default gen_random_uuid(),
    page_id uuid not null,
    block_id uuid null,
    parent_comment_id uuid null,
    author_user_id uuid not null,
    body text not null,
    anchor jsonb null,
    is_resolved boolean not null default false,
    resolved_by uuid null,
    resolved_at timestamptz null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint pk_comments primary key (id),
    constraint uq_comments_page_id_id unique (page_id, id),
    constraint fk_comments_page
        foreign key (page_id)
        references pages (id)
        on delete cascade,
    constraint fk_comments_block_same_page
        foreign key (page_id, block_id)
        references blocks (page_id, id)
        on delete cascade,
    constraint fk_comments_parent_same_page
        foreign key (page_id, parent_comment_id)
        references comments (page_id, id)
        on delete cascade,
    constraint fk_comments_author_user
        foreign key (author_user_id)
        references users (id)
        on delete restrict,
    constraint fk_comments_resolved_by
        foreign key (resolved_by)
        references users (id)
        on delete restrict,
    constraint ck_comments_anchor_is_object
        check (anchor is null or jsonb_typeof(anchor) = 'object'),
    constraint ck_comments_parent_not_self
        check (parent_comment_id is null or parent_comment_id <> id),
    constraint ck_comments_resolution_consistency
        check (
            (is_resolved = false and resolved_by is null and resolved_at is null)
            or
            (is_resolved = true and resolved_by is not null and resolved_at is not null)
        )
);

create index idx_comments_page_id_created_at_desc
    on comments (page_id, created_at desc);

create index idx_comments_page_id_block_id_created_at_desc
    on comments (page_id, block_id, created_at desc)
    where block_id is not null;

create index idx_comments_page_id_parent_comment_id_created_at_asc
    on comments (page_id, parent_comment_id, created_at asc)
    where parent_comment_id is not null;

create index idx_comments_page_id_unresolved_created_at_desc
    on comments (page_id, created_at desc)
    where is_resolved = false;
