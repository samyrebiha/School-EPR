export default async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({
        code: 'NO_SERVER_KEY',
        error: 'مفتاح GEMINI_API_KEY غير مضبوط في إعدادات Netlify Environment Variables.',
      }),
      {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const { prompt, schoolContext, history } = body || {};

    if (!prompt || typeof prompt !== 'string') {
      return new Response(
        JSON.stringify({ error: 'يرجى كتابة سؤال أو طلب التحليل.' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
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
      return new Response(
        JSON.stringify({
          error: data?.error?.message || 'حدث خطأ أثناء الاتصال بخدمة Gemini.',
        }),
        {
          status: geminiRes.status,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text || '')
        .join('\n')
        .trim() || 'لم يتم استلام رد من النموذج.';

    return new Response(JSON.stringify({ reply: text }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(
      JSON.stringify({
        error: err?.message || 'حدث خطأ داخلي في الخادم.',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
};

