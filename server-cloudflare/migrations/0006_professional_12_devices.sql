-- Align Professional plan included_devices to 12 users & 12 devices
UPDATE plans
SET included_devices = 12, updated_at = CURRENT_TIMESTAMP
WHERE id = 'professional' AND included_devices = 10;
