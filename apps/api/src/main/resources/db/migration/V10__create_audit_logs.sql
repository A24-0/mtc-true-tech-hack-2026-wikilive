create table audit_logs (
    id uuid not null default gen_random_uuid(),
    user_id uuid not null,
    action text not null,
    reference_type text not null,
    reference_id uuid not null,
    payload jsonb not null default '{}'::jsonb,
    occurred_at timestamptz not null default now(),

    constraint pk_audit_logs primary key (id),
    constraint fk_audit_logs_user
        foreign key (user_id)
        references users (id)
        on delete restrict,
    constraint ck_audit_logs_payload_is_object
        check (jsonb_typeof(payload) = 'object')
);

create index idx_audit_logs_reference_type_reference_id_occurred_at_desc
    on audit_logs (reference_type, reference_id, occurred_at desc);

create index idx_audit_logs_user_id_occurred_at_desc
    on audit_logs (user_id, occurred_at desc);

create index idx_audit_logs_occurred_at_brin
    on audit_logs using brin (occurred_at);
