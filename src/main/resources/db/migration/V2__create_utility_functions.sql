create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

create or replace function prevent_update_delete()
returns trigger
language plpgsql
as $$
begin
    raise exception 'Table "%" is append-only; % is not allowed.', tg_table_name, lower(tg_op)
        using errcode = '55000';
end;
$$;
