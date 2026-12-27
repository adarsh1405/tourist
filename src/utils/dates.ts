export function localDate(date = new Date()) {
  const year = date.getFullYear();
  return `${year}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00`);
  return Number.isFinite(date.getTime()) && localDate(date) === value;
}

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Fixed English names so the server and browser always render the same text. */
export function tripDate(start: string, dayOffset: number) {
  const date = new Date(`${start}T12:00:00`);
  date.setDate(date.getDate() + dayOffset);
  return { weekday: date.getDay(), label: `${weekdays[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]}` };
}
