-- Санал хураалт нэг орцных эсвэл бүх байрных (NULL). Орц устахад бүх байрных болно

ALTER TABLE polls ADD COLUMN entrance_id INTEGER REFERENCES entrances (id) ON DELETE SET NULL;
