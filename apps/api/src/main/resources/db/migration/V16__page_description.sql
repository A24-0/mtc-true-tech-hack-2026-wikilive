alter table pages
    add column if not exists description text not null default '';
