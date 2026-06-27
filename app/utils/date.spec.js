import {
  appDateFormat,
  dateNow,
  dateTimeUnixTimestampNow,
  daysDiff,
  msToTime,
  unixTimestampNow,
  yearMonthNow,
} from './date';

describe('date utility contracts', () => {
  it('shouldFormatYearMonthAndDateStrings_withNumericAndTextMonths', () => {
    expect(yearMonthNow({ monthInletters: false })).toMatch(/^\d{4}-\d{2}$/);
    expect(yearMonthNow({ monthInletters: true })).toMatch(/^\d{4}-[A-Za-z]{3}$/);
    expect(dateNow({ monthInletters: false })).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(dateNow({ monthInletters: true })).toMatch(/^\d{4}-[A-Za-z]{3}-\d{2}$/);
  });

  it('shouldFormatTimestampStringsAndHumanReadableDateTime', () => {
    expect(dateTimeUnixTimestampNow({ monthInletters: false })).toMatch(
      /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} \(\d+\)$/
    );
    expect(unixTimestampNow()).toMatch(/^\d+$/);
    expect(appDateFormat(new Date('2024-01-02T03:04:05Z'))).toMatch(
      /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/
    );
  });

  it('shouldConvertMillisecondsToTimeAndComputeDayDiffContracts', () => {
    expect(msToTime(0)).toBe('00:00:00');
    expect(msToTime(3661000)).toBe('01:01:00');
    expect(daysDiff('2024-01-10', '2024-01-01')).toBe(9);
  });
});
