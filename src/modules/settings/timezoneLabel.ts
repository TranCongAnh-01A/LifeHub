import type { Language } from '@/lib/ipc/contract';

const VI_NAMES: Record<string, string> = {
  'Asia/Ho_Chi_Minh': 'Hồ Chí Minh',
  'Asia/Saigon': 'Hồ Chí Minh',
};

/** Độ lệch UTC hiện tại của múi giờ, dạng "+07:00" (tính bằng Intl; lỗi thì chuỗi rỗng). */
export function utcOffset(timeZone: string, at: Date = new Date()): string {
  try {
    const part = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
      .formatToParts(at)
      .find((p) => p.type === 'timeZoneName')?.value;
    if (part === undefined) return '';
    const m = /^GMT(?:([+-])(\d{1,2})(?::(\d{2}))?)?$/.exec(part);
    if (!m) return '';
    if (!m[1]) return '+00:00';
    return `${m[1]}${m[2]!.padStart(2, '0')}:${m[3] ?? '00'}`;
  } catch {
    return '';
  }
}

/** Nhãn thân thiện, ví dụ "(UTC+07:00) Hồ Chí Minh". Giá trị lưu vẫn là mã IANA. */
export function timezoneLabel(timeZone: string, language: Language, at: Date = new Date()): string {
  const city =
    (language === 'vi' ? VI_NAMES[timeZone] : undefined) ??
    (timeZone.split('/').pop() ?? timeZone).replaceAll('_', ' ');
  const offset = utcOffset(timeZone, at);
  return offset ? `(UTC${offset}) ${city}` : city;
}
