import { supabase, isSupabaseConfigured } from '../lib/supabase';

export type TicketStatus = 'pending' | 'in_progress' | 'done';

export interface SupportTicket {
  id: string;
  school_id: string;
  school_name: string;
  sender_name: string;
  category: string;
  priority: string;
  title: string;
  description: string;
  status: TicketStatus;
  dev_note?: string;
  created_at: string;
  updated_at: string;
}

const LOCAL_TICKETS_KEY = 'school_support_tickets_local_v1';

function readLocalTickets(): SupportTicket[] {
  try {
    const raw = localStorage.getItem(LOCAL_TICKETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalTickets(items: SupportTicket[]): void {
  try {
    localStorage.setItem(LOCAL_TICKETS_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export async function fetchSupportTickets(schoolId?: string): Promise<{
  tickets: SupportTicket[];
  source: 'supabase' | 'local';
  error?: string;
}> {
  if (isSupabaseConfigured) {
    try {
      let query = supabase
        .from('support_tickets')
        .select('*')
        .order('created_at', { ascending: false });

      if (schoolId) {
        query = query.eq('school_id', schoolId);
      }

      const { data, error } = await query;
      if (!error && Array.isArray(data)) {
        return { tickets: data as SupportTicket[], source: 'supabase' };
      }
      if (error) {
        const local = readLocalTickets().filter((t) => !schoolId || t.school_id === schoolId);
        return { tickets: local, source: 'local', error: error.message };
      }
    } catch (err: any) {
      const local = readLocalTickets().filter((t) => !schoolId || t.school_id === schoolId);
      return { tickets: local, source: 'local', error: err?.message };
    }
  }

  const local = readLocalTickets().filter((t) => !schoolId || t.school_id === schoolId);
  return { tickets: local, source: 'local' };
}

export async function createSupportTicket(input: {
  schoolId: string;
  schoolName: string;
  senderName: string;
  category: string;
  priority: string;
  title: string;
  description: string;
}): Promise<{ ticket: SupportTicket; synced: boolean; error?: string }> {
  const nowIso = new Date().toISOString();
  const ticket: SupportTicket = {
    id: `tkt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    school_id: input.schoolId,
    school_name: input.schoolName,
    sender_name: input.senderName.trim() || 'مدير المدرسة',
    category: input.category,
    priority: input.priority,
    title: input.title.trim(),
    description: input.description.trim(),
    status: 'pending',
    dev_note: '',
    created_at: nowIso,
    updated_at: nowIso,
  };

  // Always save locally as backup
  const existing = readLocalTickets();
  writeLocalTickets([ticket, ...existing]);

  if (isSupabaseConfigured) {
    try {
      const { error } = await supabase.from('support_tickets').insert([ticket]);
      if (!error) {
        return { ticket, synced: true };
      }
      return { ticket, synced: false, error: error.message };
    } catch (err: any) {
      return { ticket, synced: false, error: err?.message };
    }
  }

  return { ticket, synced: false };
}

export async function updateSupportTicket(
  id: string,
  updates: { status?: TicketStatus; dev_note?: string }
): Promise<{ success: boolean; error?: string }> {
  const nowIso = new Date().toISOString();

  const local = readLocalTickets().map((t) =>
    t.id === id ? { ...t, ...updates, updated_at: nowIso } : t
  );
  writeLocalTickets(local);

  if (isSupabaseConfigured) {
    try {
      const { error } = await supabase
        .from('support_tickets')
        .update({ ...updates, updated_at: nowIso })
        .eq('id', id);

      if (!error) return { success: true };
      return { success: false, error: error.message };
    } catch (err: any) {
      return { success: false, error: err?.message };
    }
  }

  return { success: true };
}

export async function deleteSupportTicket(id: string): Promise<{ success: boolean; error?: string }> {
  const local = readLocalTickets().filter((t) => t.id !== id);
  writeLocalTickets(local);

  if (isSupabaseConfigured) {
    try {
      const { error } = await supabase.from('support_tickets').delete().eq('id', id);
      if (!error) return { success: true };
      return { success: false, error: error.message };
    } catch (err: any) {
      return { success: false, error: err?.message };
    }
  }

  return { success: true };
}

