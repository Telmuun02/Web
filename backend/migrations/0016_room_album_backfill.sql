-- Альбом гарахаас өмнө тохижуулсан өрөөнүүдийг одоогийн байдлаар нь тэр оных болгож хадгална (өмнөх байрлалын түүх хадгалагдаагүй)

INSERT OR IGNORE INTO room_album (unit_id, year, items)
SELECT unit_id, CAST(strftime('%Y', 'now', '+8 hours') AS INTEGER),
  json_group_array(json_object('id', id, 'item', item, 'x', x, 'z', z, 'rotation', rotation, 'color', color))
FROM room_items GROUP BY unit_id;
