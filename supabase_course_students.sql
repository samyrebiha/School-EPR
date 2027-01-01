-- =========================================================================
-- جدول تخزين التلاميذ والحضور كصفوف منفصلة (public.course_students)
-- يقلل حجم التحديث من ~150 كيلوبايت للفوج الكامل إلى ~1 كيلوبايت للتلميذ الواحد!
-- انسخ هذا الكود بالكامل والصقه في Supabase SQL Editor ثم اضغط Run
-- =========================================================================

-- 1. التأكد من وجود قيمة افتراضية لعمود enrolled_list في جدول courses
ALTER TABLE public.courses
  ALTER COLUMN enrolled_list SET DEFAULT '[]'::jsonb;

-- 2. إنشاء جدول صفوف التلاميذ المنفصلة لكل فوج
CREATE TABLE IF NOT EXISTS public.course_students (
  course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL,
  school_id TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  student_data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (course_id, student_id)
);

-- 3. فهارس سريعة للجلب والفرز
CREATE INDEX IF NOT EXISTS idx_course_students_course_order
  ON public.course_students (course_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_course_students_school_id
  ON public.course_students (school_id);

-- 4. تفعيل الحماية (RLS) بنفس سياسة باقي جداول النظام
ALTER TABLE public.course_students ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all operations on course_students" ON public.course_students;
CREATE POLICY "Allow all operations on course_students"
  ON public.course_students
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- 5. تفعيل المزامنة اللحظية (Realtime) لجدول التلاميذ المنفصل
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.course_students;
EXCEPTION
  WHEN duplicate_object THEN NULL;
  WHEN undefined_object THEN NULL;
END $$;

-- 6. ترحيل جميع التلاميذ الحاليين تلقائياً من courses.enrolled_list إلى course_students
-- مع الحفاظ على نفس ترتيبهم تماماً بدون فقدان أي سجل!
INSERT INTO public.course_students (course_id, student_id, school_id, sort_order, student_data, updated_at)
SELECT
  c.id AS course_id,
  elem->>'id' AS student_id,
  c.school_id,
  (ord - 1)::INTEGER AS sort_order,
  elem AS student_data,
  NOW()
FROM public.courses c
CROSS JOIN LATERAL jsonb_array_elements(COALESCE(c.enrolled_list::jsonb, '[]'::jsonb)) WITH ORDINALITY AS t(elem, ord)
WHERE elem->>'id' IS NOT NULL
ON CONFLICT (course_id, student_id) DO UPDATE
  SET school_id = EXCLUDED.school_id,
      sort_order = EXCLUDED.sort_order,
      student_data = EXCLUDED.student_data,
      updated_at = NOW();

