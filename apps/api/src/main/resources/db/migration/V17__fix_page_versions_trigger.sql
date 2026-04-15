-- page_versions was marked append-only with a trigger that blocks both UPDATE and DELETE.
-- The DELETE block prevents cascade deletion when a parent page is removed
-- (fk_page_versions_page ON DELETE CASCADE fires the trigger and throws).
-- Fix: recreate the trigger to only prevent direct UPDATEs.

drop trigger if exists trg_page_versions_prevent_update_delete on page_versions;

create trigger trg_page_versions_prevent_update
before update on page_versions
for each row
execute function prevent_update_delete();
