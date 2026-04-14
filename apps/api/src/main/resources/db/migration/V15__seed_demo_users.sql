-- Demo users for development and testing.
-- Password for both accounts: "demo1234"
-- Hash generated with BCrypt strength 10.
insert into users (id, email, password_hash, display_name, is_active)
values
    ('00000000-0000-0000-0000-000000000001',
     'alice@demo.local',
     '$2a$10$slYQmyNdgTY18LbhpqmK.OlIpivxpW6mGcPaBlmb9dkb2iRORSRua',
     'Alice Demo',
     true),
    ('00000000-0000-0000-0000-000000000002',
     'bob@demo.local',
     '$2a$10$slYQmyNdgTY18LbhpqmK.OlIpivxpW6mGcPaBlmb9dkb2iRORSRua',
     'Bob Demo',
     true)
on conflict (email) do nothing;
