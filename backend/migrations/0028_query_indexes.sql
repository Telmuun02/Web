-- Хурдлах index-ууд (EXPLAIN QUERY PLAN-аар SCAN гэж гарсан, хугацаа өнгөрөх тусам томордог хүснэгтүүд)
-- poll_votes(option_id) — Polls.results: сонголт бүрийн санал (өмнө нь сонголт бүрт бүх саналыг гүйлгэдэг байсан)
-- poll_votes(unit_id) — Polls.votesOfUnit: тоотын өгсөн саналууд (Зарлал хуудас)
-- requests(created_by) — оршин суугчийн өөрийн хүсэлтүүд (Нүүр, Хүсэлт хуудас)
CREATE INDEX poll_votes_option_id ON poll_votes (option_id);
CREATE INDEX poll_votes_unit_id ON poll_votes (unit_id);
CREATE INDEX requests_created_by ON requests (created_by);
