function parseCronField(field: string, min: number, max: number): Set<number> {
  const values = new Set<number>();
  const parts = field.split(',');
  for (const part of parts) {
    const [rangePart, stepStr] = part.split('/');
    const step = stepStr ? Number(stepStr) : 1;
    if (!Number.isInteger(step) || step <= 0) {
      throw new Error(`Invalid step in "${field}"`);
    }
    if (rangePart === '*') {
      for (let v = min; v <= max; v += step) values.add(v);
      continue;
    }
    if (rangePart.includes('-')) {
      const [sStr, eStr] = rangePart.split('-');
      const s = Number(sStr);
      const e = Number(eStr);
      if (!Number.isInteger(s) || !Number.isInteger(e) || s < min || e > max || s > e) {
        throw new Error(`Invalid range in "${field}"`);
      }
      for (let v = s; v <= e; v += step) values.add(v);
      continue;
    }
    const single = Number(rangePart);
    if (!Number.isInteger(single) || single < min || single > max) {
      throw new Error(`Value out of bounds (${min}-${max}) in "${field}"`);
    }
    if (stepStr) {
      for (let v = single; v <= max; v += step) values.add(v);
    } else {
      values.add(single);
    }
  }
  return values;
}

export interface ParsedCron {
  minutes: Set<number>;
  hours: Set<number>;
  daysOfMonth: Set<number>;
  months: Set<number>;
  daysOfWeek: Set<number>;
  domWildcard: boolean;
  dowWildcard: boolean;
}

export function parseCronExpression(expr: string): ParsedCron {
  const fields = expr.trim().split(/\s+/);
  if (fields.length !== 5) {
    throw new Error('Cron expression must have exactly 5 fields: min hour dom month dow');
  }
  const [minF, hourF, domF, monF, dowF] = fields;
  const minutes = parseCronField(minF, 0, 59);
  const hours = parseCronField(hourF, 0, 23);
  const daysOfMonth = parseCronField(domF, 1, 31);
  const months = parseCronField(monF, 1, 12);
  const rawDow = parseCronField(dowF, 0, 7);
  const daysOfWeek = new Set<number>();
  rawDow.forEach((d) => daysOfWeek.add(d === 7 ? 0 : d));
  return {
    minutes,
    hours,
    daysOfMonth,
    months,
    daysOfWeek,
    domWildcard: domF === '*',
    dowWildcard: dowF === '*',
  };
}

export function getNextCronRuns(expr: string, count = 10, fromDate = new Date()): Date[] {
  const parsed = parseCronExpression(expr);
  const runs: Date[] = [];
  const cursor = new Date(fromDate.getTime());
  cursor.setSeconds(0, 0);
  cursor.setMinutes(cursor.getMinutes() + 1);

  const maxIterations = 525_960; // ~1 year of minutes
  for (let i = 0; i < maxIterations && runs.length < count; i++) {
    const month = cursor.getMonth() + 1;
    if (!parsed.months.has(month)) {
      cursor.setMonth(cursor.getMonth() + 1, 1);
      cursor.setHours(0, 0, 0, 0);
      continue;
    }
    const domMatch = parsed.daysOfMonth.has(cursor.getDate());
    const dowMatch = parsed.daysOfWeek.has(cursor.getDay());
    const dayMatches =
      parsed.domWildcard && parsed.dowWildcard
        ? true
        : parsed.domWildcard
          ? dowMatch
          : parsed.dowWildcard
            ? domMatch
            : domMatch || dowMatch;

    if (!dayMatches) {
      cursor.setDate(cursor.getDate() + 1);
      cursor.setHours(0, 0, 0, 0);
      continue;
    }
    if (!parsed.hours.has(cursor.getHours())) {
      cursor.setHours(cursor.getHours() + 1, 0, 0, 0);
      continue;
    }
    if (parsed.minutes.has(cursor.getMinutes())) {
      runs.push(new Date(cursor.getTime()));
    }
    cursor.setMinutes(cursor.getMinutes() + 1);
  }
  return runs;
}

export function describeCron(expr: string, locale: 'zh-CN' | 'en'): string {
  const fields = expr.trim().split(/\s+/);
  if (fields.length !== 5) return '';
  const [min, hour, dom, mon, dow] = fields;
  const zh = locale === 'zh-CN';

  if (expr.trim() === '* * * * *') return zh ? '每分钟执行一次' : 'Every minute';
  if (min.startsWith('*/') && hour === '*' && dom === '*' && mon === '*' && dow === '*') {
    return zh ? `每隔 ${min.slice(2)} 分钟执行一次` : `Every ${min.slice(2)} minutes`;
  }
  if (/^\d+$/.test(min) && hour === '*' && dom === '*' && mon === '*' && dow === '*') {
    return zh ? `每小时的第 ${min} 分钟执行` : `At minute ${min} of every hour`;
  }
  if (/^\d+$/.test(min) && /^\d+$/.test(hour) && dom === '*' && mon === '*' && dow === '*') {
    const t = `${hour.padStart(2, '0')}:${min.padStart(2, '0')}`;
    return zh ? `每天 ${t} 执行` : `Every day at ${t}`;
  }

  const parts: string[] = [];
  parts.push(zh ? `分钟: ${min}` : `Min: ${min}`);
  parts.push(zh ? `小时: ${hour}` : `Hour: ${hour}`);
  parts.push(zh ? `日: ${dom}` : `Day: ${dom}`);
  parts.push(zh ? `月: ${mon}` : `Month: ${mon}`);
  parts.push(zh ? `周: ${dow}` : `Weekday: ${dow}`);
  return parts.join(' · ');
}
