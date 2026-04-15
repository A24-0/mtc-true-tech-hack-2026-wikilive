create table notifications (
    id           uuid        not null default gen_random_uuid(),
    recipient_id uuid        not null,
    type         varchar(50) not null,
    page_id      uuid              null,
    actor_id     uuid              null,
    message      text              not null,
    is_read      boolean           not null default false,
    read_at      timestamptz       null,
    created_at   timestamptz       not null default now(),

    constraint pk_notifications
        primary key (id),
    constraint fk_notifications_recipient
        foreign key (recipient_id)
        references users (id)
        on delete cascade,
    constraint fk_notifications_page
        foreign key (page_id)
        references pages (id)
        on delete cascade,
    constraint fk_notifications_actor
        foreign key (actor_id)
        references users (id)
        on delete set null,
    constraint ck_notifications_read_at
        check (is_read = false or read_at is not null)
);

create index idx_notifications_recipient_created_at_desc
    on notifications (recipient_id, created_at desc);

create index idx_notifications_recipient_unread
    on notifications (recipient_id)
    where is_read = false;
