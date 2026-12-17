/**
 * Backend-ийн кодыг монгол нэр болгох (admin хуудсууд)
 * categories — хүсэлтийн төрөл; positions — ажилтны албан тушаал; methods — төлбөрийн хэлбэр;
 * invoiceStatus — нэхэмжлэлийн төлөв { label, tone } (Pill); stages — хүсэлтийн шат
 */
export const categories = { plumbing: 'Сантехник', electrical: 'Цахилгаан', elevator: 'Лифт', cleaning: 'Цэвэрлэгээ', other: 'Бусад' }
export const positions = { chairman: 'СӨХ-ийн дарга', accountant: 'Нягтлан', technician: 'Засварчин', staff: 'Ажилтан' }
export const methods = { cash: 'Бэлэн', bank: 'Дансаар', qpay: 'QPay', card: 'Картаар' }
export const invoiceStatus = {
  unpaid: { label: 'Төлөөгүй', tone: 'yellow' },
  partial: { label: 'Дутуу', tone: 'orange' },
  paid: { label: 'Төлсөн', tone: 'green' },
  overdue: { label: 'Хэтэрсэн', tone: 'red' },
}
export const stages = { new: 'Шинэ', assigned: 'Хуваарилсан', progress: 'Хийгдэж буй', done: 'Шийдэгдсэн' }
