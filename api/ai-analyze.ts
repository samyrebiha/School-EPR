export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(400).json({
      code: 'NO_SERVER_KEY',
      error: 'مفتاح GEMINI_API_KEY غير مضبوط في إعدادات الخادم (Vercel Environment Variables).',
    });
    return;
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const { prompt, schoolContext, history } = body;

    if (!prompt || typeof prompt !== 'string') {
      res.status(400).json({ error: 'يرجى كتابة سؤال أو طلب التحليل.' });
      return;
    }

    const systemInstruction = `أنت مستشار إداري ومحلل أداء ذكي لمدرسة خاصة / مركز دعم مدرسي في الجزائر (العملة: الدينار الجزائري دج).
تعتمد حصراً على البيانات الحقيقية المرفقة أدناه لتقديم تحليل دقيق، عملي، ومباشر لصاحب المدرسة بلغة عربية واضحة ومرتبة بنقاط وعناوين قصيرة.
لا تخترع أرقاماً غير موجودة في البيانات. إذا سُئلت عن شيء غير موجود، وضّح ذلك ببساطة.

بيانات المدرسة الحالية:
${JSON.stringify(schoolContext || {}, null, 2)}`;

    const contents: Array<{ role: string; parts: Array<{ text: string }> }> = [];

    if (Array.isArray(history)) {
      for (const item of history.slice(-6)) {
        if (item && (item.role === 'user' || item.role === 'model') && typeof item.text === 'string') {
          contents.push({
            role: item.role,
            parts: [{ text: item.text }],
          });
        }
      }
    }

    contents.push({
      role: 'user',
      parts: [{ text: prompt }],
    });

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: systemInstruction }],
          },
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
      res.status(geminiRes.status).json({
        error: data?.error?.message || 'حدث خطأ أثناء الاتصال بخدمة Gemini.',
      });
      return;
    }

    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text || '')
        .join('\n')
        .trim() || 'لم يتم استلام رد من النموذج.';

    res.status(200).json({ reply: text });
  } catch (err: any) {
    res.status(500).json({
      error: err?.message || 'حدث خطأ داخلي في الخادم.',
    });
  }
}

