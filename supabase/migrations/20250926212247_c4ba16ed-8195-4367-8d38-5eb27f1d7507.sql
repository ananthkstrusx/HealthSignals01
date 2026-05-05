-- Enable network HTTP functions used by database triggers/policies
-- Fixes: schema "net" does not exist
create extension if not exists pg_net;