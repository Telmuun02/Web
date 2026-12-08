/**
 * Нийтийн талбайн камерууд — одоохондоо R2 дахь урьдчилан бичсэн mp4 (clips/ хавтас).
 * Жинхэнэ камер ирэхэд key-ийн оронд HLS хаяг өгөхөд хэрэглэгчийн тал бараг өөрчлөгдөхгүй.
 * EPOCH — бүх үзэгч ижил агшнаас тоглуулах эхлэл цаг (сек): currentTime = (now - EPOCH) % duration
 */

var EPOCH = 1796659200;

var list = [
  { id: 'parking', name: 'Зогсоол', key: 'clips/parking.mp4' },
  { id: 'street', name: 'Орцны гадна', key: 'clips/street.mp4' },
  { id: 'carpark', name: 'Зогсоол · зам', key: 'clips/carpark.mp4' },
  { id: 'night', name: 'Зогсоол · шөнө', key: 'clips/parking_night.mp4' },
];

module.exports = { EPOCH, list };
