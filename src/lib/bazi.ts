import { Solar, Lunar, EightChar } from 'lunar-javascript';

export interface BaziInfo {
  year: string;
  month: string;
  day: string;
  hour: string;
  fiveElements: string[];
  dayMaster: string;
  luckyElements: string[];
}

export function calculateBazi(date: Date, hour?: number): BaziInfo {
  const solar = Solar.fromDate(date);
  const lunar = solar.getLunar();
  const eightChar = lunar.getEightChar();

  // Set hour if provided
  if (hour !== undefined) {
    eightChar.setSect(2); // Use standard sect
  }

  const year = eightChar.getYear();
  const month = eightChar.getMonth();
  const day = eightChar.getDay();
  const h = eightChar.getTime();

  const dayMaster = day.substring(0, 1); // The Heavenly Stem of the day

  // A very simplified Five Elements extraction
  const elements = [
    eightChar.getYearWuXing(),
    eightChar.getMonthWuXing(),
    eightChar.getDayWuXing(),
    eightChar.getTimeWuXing()
  ];

  return {
    year,
    month,
    day,
    hour: h,
    fiveElements: elements,
    dayMaster,
    luckyElements: [] // This would normally be calculated based on strength, but we'll let Gemini refine this
  };
}

export function getDailyFortune(date: Date, userBazi: BaziInfo) {
  const solar = Solar.fromDate(date);
  const lunar = solar.getLunar();
  const eightChar = lunar.getEightChar();
  
  return {
    date: solar.toFullString(),
    ganZhi: `${eightChar.getYear()} ${eightChar.getMonth()} ${eightChar.getDay()}`,
    elements: [eightChar.getYearWuXing(), eightChar.getMonthWuXing(), eightChar.getDayWuXing()]
  };
}
