create trigger trg_users_set_updated_at
before update on users
for each row
execute function set_updated_at();

create trigger trg_file_assets_set_updated_at
before update on file_assets
for each row
execute function set_updated_at();

create trigger trg_page_templates_set_updated_at
before update on page_templates
for each row
execute function set_updated_at();

create trigger trg_pages_set_updated_at
before update on pages
for each row
execute function set_updated_at();

create trigger trg_blocks_set_updated_at
before update on blocks
for each row
execute function set_updated_at();

create trigger trg_comments_set_updated_at
before update on comments
for each row
execute function set_updated_at();

create trigger trg_page_versions_prevent_update_delete
before update or delete on page_versions
for each row
execute function prevent_update_delete();

create trigger trg_audit_logs_prevent_update_delete
before update or delete on audit_logs
for each row
execute function prevent_update_delete();
