/**
 * 3D өрөөний тавилгын жагсаалт (дэлгүүр). DB-д зөвхөн room_items.item-д түлхүүр, color-д сонгосон өнгө хадгалагдана.
 * Тавилга бүр: key, name, category (дэлгүүрийн таб), price (од), w × d — шалан дээр эзлэх нүд (x, z чиглэлд).
 * COLORS — айлын сонгож болох өнгөнүүд (тавилгын үндсэн хэсэгт). Зураг нь frontend-ийн components/Room/Furniture.jsx-д түлхүүрээрээ.
 *
 * find(key) - түлхүүрээр нэг тавилга
 * validColor(color) - COLORS-д байгаа эсэх
 */

var CATALOG = [
  { key: 'stool', name: 'Сандал (жижиг)', category: 'Суудал', price: 1, w: 1, d: 1 },
  { key: 'chair', name: 'Сандал', category: 'Суудал', price: 1, w: 1, d: 1 },
  { key: 'armchair', name: 'Түшлэгтэй сандал', category: 'Суудал', price: 3, w: 1, d: 1 },
  { key: 'sofa', name: 'Буйдан', category: 'Суудал', price: 4, w: 3, d: 1 },
  { key: 'coffee_table', name: 'Жижиг ширээ', category: 'Ширээ', price: 2, w: 2, d: 1 },
  { key: 'desk', name: 'Бичгийн ширээ', category: 'Ширээ', price: 2, w: 2, d: 1 },
  { key: 'table', name: 'Хоолны ширээ', category: 'Ширээ', price: 3, w: 2, d: 2 },
  { key: 'single_bed', name: 'Ганц ор', category: 'Унтлага', price: 3, w: 1, d: 2 },
  { key: 'bed', name: 'Давхар ор', category: 'Унтлага', price: 5, w: 2, d: 3 },
  { key: 'bookshelf', name: 'Номын тавиур', category: 'Хадгалалт', price: 3, w: 2, d: 1 },
  { key: 'wardrobe', name: 'Шүүгээ', category: 'Хадгалалт', price: 4, w: 2, d: 1 },
  { key: 'tv', name: 'Зурагт', category: 'Цахилгаан бараа', price: 4, w: 2, d: 1 },
  { key: 'computer', name: 'Компьютер', category: 'Цахилгаан бараа', price: 4, w: 2, d: 1 },
  { key: 'console', name: 'Тоглоомын консол', category: 'Цахилгаан бараа', price: 3, w: 1, d: 1 },
  { key: 'fridge', name: 'Хөргөгч', category: 'Гэр ахуй', price: 4, w: 1, d: 1 },
  { key: 'washer', name: 'Угаалгын машин', category: 'Гэр ахуй', price: 4, w: 1, d: 1 },
  { key: 'lamp', name: 'Шалны гэрэл', category: 'Гэрэл', price: 1, w: 1, d: 1 },
  { key: 'desk_lamp', name: 'Ширээний гэрэл', category: 'Гэрэл', price: 2, w: 1, d: 1 },
  { key: 'plant', name: 'Ургамал', category: 'Чимэглэл', price: 1, w: 1, d: 1 },
  { key: 'rug', name: 'Хивс', category: 'Чимэглэл', price: 1, w: 2, d: 2 },
];

var COLORS = ['#9a6b45', '#5a7fa8', '#c0504d', '#4f9a5a', '#e8e2d6', '#3b3b3f'];

function find(key) {
  return CATALOG.find(function (f) { return f.key === key; });
}

function validColor(color) {
  return COLORS.indexOf(color) !== -1;
}

module.exports = { CATALOG, COLORS, find, validColor };
