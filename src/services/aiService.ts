import { Course, Teacher } from '../types';

export const GEMINI_LOCAL_KEY_STORAGE = 'school_gemini_api_key';

export interface SchoolAiSummary {
  schoolName: string;
  date: string;
  totals: {
    activeCourses: number;
    activeTeachers: number;
    activeStudents: number;
    archivedStudents: number;
    paidStudents: number;
    unpaidStudents: number;
    exemptStudents: number;
    totalDebtDzd: number;
    todayAttended: number;
    todayAbsent: number;
    collectionRatePercent: number;
  };
  coursesBreakdown: Array<{
    title: string;
    teacherName: string;
    subject: string;
    level: string;
    activeStudents: number;
    paidStudents: number;
    unpaidStudents: number;
    exemptStudents: number;
    totalDebtDzd: number;
    consumedSessions: number;
    todayAttended: number;
  }>;
  attentionStudents: Array<{
    fullName: string;
    courseTitle: string;
    attended: number;
    total: number;
    debtDzd: number;
    reason: string;
  }>;
}

export interface AiChatMessage {
  role: 'user' | 'model';
  text: string;
}

export function getSavedGeminiApiKey(): string {
  try {
    return (
      localStorage.getItem(GEMINI_LOCAL_KEY_STORAGE) ||
      import.meta.env.VITE_GEMINI_API_KEY ||
      ''
    ).trim();
  } catch {
    return (import.meta.env.VITE_GEMINI_API_KEY || '').trim();
  }
}

export function saveGeminiApiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) {
      localStorage.setItem(GEMINI_LOCAL_KEY_STORAGE, trimmed);
    } else {
      localStorage.removeItem(GEMINI_LOCAL_KEY_STORAGE);
    }
  } catch {
    // ignore storage errors
  }
}

export function buildSchoolAiSummary(
  schoolName: string,
  courses: Course[],
  teachers: Teacher[]
): SchoolAiSummary {
  const todayStr = new Date().toISOString().split('T')[0];

  let activeStudents = 0;
  let archivedStudents = 0;
  let paidStudents = 0;
  let unpaidStudents = 0;
  let exemptStudents = 0;
  let totalDebtDzd = 0;
  let todayAttended = 0;
  let todayAbsent = 0;

  const attentionStudents: SchoolAiSummary['attentionStudents'] = [];

  const coursesBreakdown = courses.map((course) => {
    const list = course.enrolledList || [];
    const activeList = list.filter((s) => s.status !== 'inactive');
    archivedStudents += list.length - activeList.length;

    let cPaid = 0;
    let cUnpaid = 0;
    let cExempt = 0;
    let cDebt = 0;
    let cConsumed = 0;
    let cTodayAttended = 0;

    for (const std of activeList) {
      activeStudents++;
      const debt = std.totalDebt || 0;
      const attended = std.attendedSessions || 0;
      const total = std.totalSessions || course.totalSessionsDefault || 4;
      cConsumed += attended;

      if (std.isExempt) {
        exemptStudents++;
        cExempt++;
      } else if (debt > 0) {
        unpaidStudents++;
        cUnpaid++;
        totalDebtDzd += debt;
        cDebt += debt;
      } else {
        paidStudents++;
        cPaid++;
      }

      const todayLog = (std.attendanceLogs || []).find((l) => l && l.date === todayStr);
      const st = todayLog?.status || todayLog?.type;
      if (st === 'present' || st === 'late' || st === 'single_session') {
        todayAttended++;
        cTodayAttended++;
      } else if (st === 'absent_counted' || st === 'absent_uncounted') {
        todayAbsent++;
      }

      if (!std.isExempt && debt > 0 && attended >= 2) {
        attentionStudents.push({
          fullName: std.fullName,
          courseTitle: course.title,
          attended,
          total,
          debtDzd: debt,
          reason: attended >= total ? 'أنهى الحصص وعليه دين غير مسدد' : 'حضر حصتين بالدين (وصل للحد الأقصى)',
        });
      } else if (attended >= total && debt <= 0 && !std.isExempt) {
        attentionStudents.push({
          fullName: std.fullName,
          courseTitle: course.title,
          attended,
          total,
          debtDzd: 0,
          reason: 'أنهى حصصه ويحتاج تجديد الاشتراك',
        });
      }
    }

    return {
      title: course.title,
      teacherName: course.teacherName,
      subject: course.subject || '—',
      level: course.academicLevel || '—',
      activeStudents: activeList.length,
      paidStudents: cPaid,
      unpaidStudents: cUnpaid,
      exemptStudents: cExempt,
      totalDebtDzd: cDebt,
      consumedSessions: cConsumed,
      todayAttended: cTodayAttended,
    };
  });

  const billableStudents = paidStudents + unpaidStudents;
  const collectionRatePercent =
    billableStudents > 0 ? Math.round((paidStudents / billableStudents) * 100) : 100;

  return {
    schoolName,
    date: todayStr,
    totals: {
      activeCourses: courses.length,
      activeTeachers: teachers.length,
      activeStudents,
      archivedStudents,
      paidStudents,
      unpaidStudents,
      exemptStudents,
      totalDebtDzd,
      todayAttended,
      todayAbsent,
      collectionRatePercent,
    },
    coursesBreakdown,
    attentionStudents: attentionStudents.slice(0, 20),
  };
}

export async function askSchoolGeminiAi(params: {
  prompt: string;
  schoolContext: SchoolAiSummary;
  history?: AiChatMessage[];
}): Promise<{ reply?: string; error?: string; needsKey?: boolean }> {
  const { prompt, schoolContext, history = [] } = params;

  // 1. Try server endpoint first (/api/ai-analyze on Vercel)
  try {
    const serverRes = await fetch('/api/ai-analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, schoolContext, history }),
    });

    if (serverRes.ok) {
      const data = await serverRes.json();
      if (data?.reply) {
        return { reply: data.reply };
      }
    } else if (serverRes.status !== 404) {
      const errData = await serverRes.json().catch(() => ({}));
      if (errData?.code !== 'NO_SERVER_KEY') {
        return { error: errData?.error || 'تعذر الحصول على رد من خادم الذكاء الاصطناعي.' };
      }
    }
  } catch {
    // Fall through to client-side fallback if local dev or offline from /api
  }

  // 2. Fallback to user-configured Gemini API Key (localStorage or VITE_GEMINI_API_KEY)
  const localKey = getSavedGeminiApiKey();
  if (!localKey) {
    return {
      needsKey: true,
      error:
        'مفتاح Gemini API غير مضبوط بعد. أضف مفتاح GEMINI_API_KEY في إعدادات Vercel أو أدخله هنا لتفعيل التحليل الذكي مباشرة.',
    };
  }

  const systemInstruction = `أنت مستشار إداري ومحلل أداء ذكي لمدرسة خاصة / مركز دعم مدرسي في الجزائر (العملة: الدينار الجزائري دج).
تعتمد حصراً على البيانات الحقيقية المرفقة أدناه لتقديم تحليل دقيق، عملي، ومباشر لصاحب المدرسة بلغة عربية واضحة ومرتبة بنقاط وعناوين قصيرة.
لا تخترع أرقاماً غير موجودة في البيانات.

بيانات المدرسة الحالية:
${JSON.stringify(schoolContext, null, 2)}`;

  const contents = [
    ...history.slice(-6).map((h) => ({
      role: h.role,
      parts: [{ text: h.text }],
    })),
    {
      role: 'user',
      parts: [{ text: prompt }],
    },
  ];

  try {
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(localKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemInstruction }] },
          contents,
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 2048,
          },
        }),
      }
    );

    const data = await geminiRes.json();
    if (!geminiRes.ok) {
      return {
        error: data?.error?.message || 'فشل الاتصال بـ Gemini API. تأكد من صحة المفتاح.',
      };
    }

    const reply =
      data?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text || '')
        .join('\n')
        .trim() || 'لم يتم استلام رد من النموذج.';

    return { reply };
  } catch (err: any) {
    return { error: err?.message || 'تعذر الاتصال بخدمة Gemini.' };
  }
}

