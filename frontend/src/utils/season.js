export function isNewYear() {
  const today = new Date()
  const day = (today.getMonth() + 1) * 100 + today.getDate()
  return day >= 1215 || day <= 115
}
