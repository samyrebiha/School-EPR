-- =========================================================
-- جدول طلبات الدعم والصيانة والتحسينات (support_tickets)
-- انسخ هذا الكود والصقه في Supabase SQL Editor ثم اضغط Run
-- =========================================================

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL,
  school_name TEXT NOT NULL DEFAULT 'مدرسة النور',
  sender_name TEXT NOT NULL DEFAULT 'مدير المدرسة',
  category TEXT NOT NULL DEFAULT 'تحسين وتطوير',
  priority TEXT NOT NULL DEFAULT 'عادي',
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | in_progress | done
  dev_note TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- فهرس لتسريع جلب الطلبات مرتبة من الأحدث للأقدم
CREATE INDEX IF NOT EXISTS idx_support_tickets_created_at
  ON public.support_tickets (created_at DESC);

-- تفعيل الحماية (RLS) مع السماح للتطبيق بالقراءة والكتابة والتحديث والحذف
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all operations on support_tickets" ON public.support_tickets;
CREATE POLICY "Allow all operations on support_tickets"
  ON public.support_tickets
  FOR ALL
  USING (true)
  WITH CHECK (true);

