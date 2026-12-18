-- Version 8: gift wrapping. Additive only – nothing existing is changed or removed. Safe to run twice.
-- The service is switched on (and its price set) in Admin → Store settings → Gift wrapping; it is off until then.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS gift_wrap BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS gift_wrap_fee INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS gift_message VARCHAR(300) NOT NULL DEFAULT '';
