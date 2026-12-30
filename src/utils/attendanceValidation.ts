import { Student, SessionAttendanceLog } from '../types';
import { formatDZD } from './formatters';

export interface AttendanceValidationResult {
  allowed: boolean;
  blockReason?: 'already_attended_today' | 'cooldown_2h' | 'cooldown_10m' | 'debt_second_session' | 'sessions_exceeded';
  errorTitle?: string;
  errorMessage?: string;
  warningMessage?: string;
  lastAttendanceTime?: string;
  remainingMinutes?: number;
  debtAmount?: number;
}

/**
 * Extracts a numeric epoch timestamp (ms) from an attendance log.
 */
export function getAttendanceLogTimestamp(log: SessionAttendanceLog): number {
  if (!log) return 0;

  // 1. Try extracting timestamp from log id (e.g. 'log-1740000000000' or 'log-single-1740000000000')
  if (log.id && log.id.startsWith('log-')) {
    const parts = log.id.split('-');
    for (const part of parts) {
      const num = Number(part);
      if (!isNaN(num) && num > 1600000000000 && num < 2500000000000) {
        return num;
      }
    }
  }

  // 2. Try parsing date + time
  if (log.date) {
    const timeStr = log.time || '00:00:00';
    const normalizedTime = timeStr.length === 5 ? `${timeStr}:00` : timeStr;
    const parsed = new Date(`${log.date}T${normalizedTime}`).getTime();
    if (!isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  }

  return 0;
}

export function isAttendedLogStatus(l?: SessionAttendanceLog | null): boolean {
  if (!l) return false;
  const st = l.status || l.type;
  return st === 'present' || st === 'late' || st === 'single_session';
}

/**
 * Checks if the student was registered for attendance within the given cooldown window (default 2 hours).
 */
export function checkAttendance2HourCooldown(
  student: Student,
  nowMs: number = Date.now(),
  cooldownMs: number = 2 * 60 * 60 * 1000
): {
  inCooldown: boolean;
  lastTime?: string;
  remainingMinutes: number;
  lastLog?: SessionAttendanceLog;
} {
  const logs = student.attendanceLogs || [];
  const attendanceLogs = logs.filter((l) => isAttendedLogStatus(l));

  if (attendanceLogs.length === 0) {
    return { inCooldown: false, remainingMinutes: 0 };
  }

  // Find latest attendance log by timestamp
  let latestTs = 0;
  let latestLog: SessionAttendanceLog | undefined;

  for (const log of attendanceLogs) {
    const ts = getAttendanceLogTimestamp(log);
    if (ts > latestTs) {
      latestTs = ts;
      latestLog = log;
    }
  }

  if (!latestLog || latestTs === 0) {
    return { inCooldown: false, remainingMinutes: 0 };
  }

  const diffMs = nowMs - latestTs;
  const totalCooldownMinutes = Math.ceil(cooldownMs / 60000);

  if (diffMs >= 0 && diffMs < cooldownMs) {
    const elapsedMinutes = Math.floor(diffMs / 60000);
    const remainingMinutes = Math.max(1, totalCooldownMinutes - elapsedMinutes);
    return {
      inCooldown: true,
      lastTime: latestLog.time || new Date(latestTs).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      remainingMinutes,
      lastLog: latestLog,
    };
  }

  return { inCooldown: false, remainingMinutes: 0 };
}

/**
 * Validates whether a student can be marked present/attended:
 * 1. RFID mode: Same-day duplicate guard + 2-hour cooldown.
 * 2. Manual mode: Allows multiple registrations per day after a 10-minute cooldown.
 * 3. Debt Rule: A student with debt can attend UP TO 2 sessions. On the 3rd session (attendedSessions >= 2) with debt, attendance is strictly blocked.
 */
export function validateStudentAttendanceRegistration(
  student: Student,
  nowMs: number = Date.now(),
  mode: 'rfid' | 'manual' = 'rfid'
): AttendanceValidationResult {
  if (!student) {
    return { allowed: false, errorMessage: 'بيانات التلميذ غير متوفرة' };
  }

  const todayStr = new Date(nowMs).toISOString().split('T')[0];
  const logs = student.attendanceLogs || [];

  // 1. Strict Same-Day Guard (Applies to RFID/Barcode cards ONLY; manual allows >1 after 10 mins)
  if (mode !== 'manual') {
    const existingTodayLog = logs.find((l) => l && l.date === todayStr && isAttendedLogStatus(l));

    if (existingTodayLog) {
      const timeFormatted = existingTodayLog.time || 'اليوم';
      return {
        allowed: false,
        blockReason: 'already_attended_today',
        lastAttendanceTime: timeFormatted,
        errorTitle: 'التلميذ حاضر بالفعل اليوم',
        errorMessage: `التلميذ "${student.fullName}" مسجل حضوره بالفعل لهذا اليوم الساعة ${timeFormatted}. يُمنع تسجيل حضور ثانٍ بالبطاقة في نفس اليوم!`,
      };
    }
  }

  const totalDebt = student.totalDebt || 0;
  const hasDebt = !student.isExempt && totalDebt > 0;
  const attendedSessions = student.attendedSessions || 0;

  // 2. Sessions Exceeded Rule: student consumed all subscription sessions → require renewal first.
  const totalSessions = student.totalSessions || 0;
  const isCarriedOverCycle = logs.some((l) => l && (l.status === 'renewed' || l.type === 'renewed') && l.notes?.includes('ترحيل'));
  if (!student.isExempt && (totalSessions > 1 || isCarriedOverCycle) && attendedSessions >= totalSessions) {
    return {
      allowed: false,
      blockReason: 'sessions_exceeded' as const,
      errorTitle: 'انتهت حصص الاشتراك - تجديد مطلوب',
      errorMessage: `التلميذ "${student.fullName}" استهلك كامل حصص اشتراكه (${attendedSessions}/${totalSessions}). يجب إعادة الاشتراك قبل تسجيل أي حصة جديدة.`,
    };
  }

  // 3. Debt Rule: Can study up to TWO sessions if in debt. On 3rd session (attendedSessions >= 2), blocked.
  if (hasDebt && attendedSessions >= 2) {
    return {
      allowed: false,
      blockReason: 'debt_second_session',
      debtAmount: totalDebt,
      errorTitle: 'ممنوع التسجيل - مستحقات مالية غير مسددة',
      errorMessage: `لا يمكن تسجيل التلميذ "${student.fullName}" لوجود دين غير مسدد بذمته (${formatDZD(totalDebt)}). يُسمح بدراسة حصتين فقط بالدين وقد استنفذهما، ولا يمكن تسجيل الحصة الثالثة إلا بعد تسديد المتأخرات!`,
    };
  }

  // 4. Cooldown Rule: 10 minutes for manual clicks, 2 hours for RFID cards
  const cooldownMs = mode === 'manual' ? 10 * 60 * 1000 : 2 * 60 * 60 * 1000;
  const cooldown = checkAttendance2HourCooldown(student, nowMs, cooldownMs);
  if (cooldown.inCooldown) {
    if (mode === 'manual') {
      return {
        allowed: false,
        blockReason: 'cooldown_10m',
        lastAttendanceTime: cooldown.lastTime,
        remainingMinutes: cooldown.remainingMinutes,
        errorTitle: 'انتظر 10 دقائق بين كل عملية',
        errorMessage: `يمكن تسجيل الحضور يدوياً أكثر من مرة، لكن يجب انتظار 10 دقائق من آخر تسجيل (الساعة ${cooldown.lastTime} — متبقي ${cooldown.remainingMinutes} دقيقة).`,
      };
    }
    return {
      allowed: false,
      blockReason: 'cooldown_2h',
      lastAttendanceTime: cooldown.lastTime,
      remainingMinutes: cooldown.remainingMinutes,
      errorTitle: 'تكرار التسجيل غير مسموح (قفل الساعتين)',
      errorMessage: `لا يمكن تسجيل حضور التلميذ "${student.fullName}" مرتين بالبطاقة إلا بعد مرور ساعتين! سُجّل الحضور سابقاً الساعة ${cooldown.lastTime} (متبقي ${cooldown.remainingMinutes} دقيقة).`,
    };
  }

  // If student has debt and attendedSessions < 2, allow with advisory warning
  const warningMessage =
    hasDebt && attendedSessions < 2
      ? `تنبيه مالي: التلميذ عليه دين غير مسدد (${formatDZD(totalDebt)}). هذه الحصة رقم ${attendedSessions + 1} من أصل حصتين مسموحتين بالدين، ولن يسمح له النظام بتسجيل الحصة الثالثة إلا بعد تسديد دينه.`
      : undefined;

  return {
    allowed: true,
    warningMessage,
  };
}

/**
 * Calculates the current session number of the group.
 * If attendance was already recorded today for any student in the group,
 * the group is currently in session `maxSessions`.
 * If no one attended today yet, the upcoming session for the group is `maxSessions + 1`.
 * If the course has never held any sessions, it is at session 1.
 */
export function calculateCurrentGroupSession(course?: { enrolledList?: Student[] } | null): number {
  const students = course?.enrolledList || [];
  if (students.length === 0) return 1;

  const todayStr = new Date().toISOString().split('T')[0];
  let maxSessions = 0;
  let hasAttendanceToday = false;

  for (const s of students) {
    const logs = s.attendanceLogs || [];
    const renewIdx = logs.findIndex((l) => l.status === 'renewed');
    const cycleLogs = renewIdx === -1 ? logs : logs.slice(0, renewIdx);
    const validLogs = cycleLogs.filter((l) => {
      const st = l.status || l.type;
      return st === 'present' || st === 'late' || st === 'absent_counted' || st === 'absent_uncounted' || st === 'single_session';
    });

    const attendedCount = Math.max(s.attendedSessions || 0, validLogs.length);
    if (attendedCount > maxSessions) {
      maxSessions = attendedCount;
    }

    if (logs.some((l) => l.date === todayStr && isAttendedLogStatus(l))) {
      hasAttendanceToday = true;
    }
  }

  if (maxSessions === 0) {
    return 1;
  }

  return hasAttendanceToday ? Math.max(1, maxSessions) : maxSessions + 1;
}

/**
 * Calculates the automatically detected missed sessions for a newly joining student.
 * Formula requested: (الحصة التي فيها الفوج الآن) - 1
 */
export function calculateAutoMissedSessions(course?: { enrolledList?: Student[] } | null): number {
  const currentSession = calculateCurrentGroupSession(course);
  return Math.max(0, currentSession - 1);
}


const AZERTY_AND_ARABIC_DIGIT_MAP: Record<string, string> = {
  à: '0',
  '&': '1',
  é: '2',
  '"': '3',
  "'": '4',
  '(': '5',
  '-': '6',
  è: '7',
  _: '8',
  ç: '9',
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
};

/**
 * Normalizes RFID / Barcode input to pure ASCII digits (0-9) ONLY.
 * Handles French AZERTY unshifted symbols (à&é"'(-è_ç) and Arabic-Indic digits.
 */
export function normalizeRfidDigits(raw: string): string {
  if (!raw) return '';
  let out = '';
  for (const ch of raw) {
    if (ch >= '0' && ch <= '9') {
      out += ch;
    } else if (AZERTY_AND_ARABIC_DIGIT_MAP[ch] !== undefined) {
      out += AZERTY_AND_ARABIC_DIGIT_MAP[ch];
    }
  }
  return out;
}

/**
 * Extracts a pure digit (0-9) from a KeyboardEvent regardless of Windows keyboard layout (Arabic/French/English).
 */
export function extractDigitFromKeyEvent(e: KeyboardEvent): string {
  if (e.code && e.code.startsWith('Digit') && e.code.length === 6) {
    return e.code[5];
  }
  if (e.code && e.code.startsWith('Numpad') && e.code.length === 7 && e.code[6] >= '0' && e.code[6] <= '9') {
    return e.code[6];
  }
  return normalizeRfidDigits(e.key);
}
