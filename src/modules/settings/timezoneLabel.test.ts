import { timezoneLabel, utcOffset } from './timezoneLabel';

describe('timezoneLabel', () => {
  const at = new Date('2026-11-29T00:00:00Z');

  it('hiện "(UTC+07:00) Hồ Chí Minh" cho Asia/Ho_Chi_Minh', () => {
    expect(timezoneLabel('Asia/Ho_Chi_Minh', 'vi', at)).toBe('(UTC+07:00) Hồ Chí Minh');
    expect(timezoneLabel('Asia/Ho_Chi_Minh', 'en', at)).toBe('(UTC+07:00) Ho Chi Minh');
  });

  it('múi giờ khác: lấy tên thành phố cuối mã IANA, tính offset bằng Intl', () => {
    expect(timezoneLabel('America/New_York', 'vi', at)).toBe('(UTC-05:00) New York');
    expect(utcOffset('UTC', at)).toBe('+00:00');
  });

  it('mã sai thì trả về tên thô, không ném lỗi', () => {
    expect(timezoneLabel('Khong/Co_That', 'vi', at)).toBe('Co That');
  });
});
