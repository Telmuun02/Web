-- Орцны нэг давхарт хэдэн айл байгаа. Байгаа орцуудад тоотуудын хамгийн олон айлтай давхраас бөглөнө

ALTER TABLE entrances ADD COLUMN units_per_floor INTEGER;

UPDATE entrances SET units_per_floor = (
  SELECT COUNT(*) FROM units u WHERE u.entrance_id = entrances.id GROUP BY u.floor ORDER BY COUNT(*) DESC LIMIT 1
);
