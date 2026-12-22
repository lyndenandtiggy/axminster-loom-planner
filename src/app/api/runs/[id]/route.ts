import { createServerClient } from '@/lib/supabase';
import { NextRequest } from 'next/server';
import { requireSession } from '@/lib/auth/require-session';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = requireSession(request);
  if (unauthorized) return unauthorized;

  const supabase = createServerClient();
  const { id } = await params;
  const body = await request.json();

  const { data, error } = await supabase
    .from('runs')
    .update(body)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json(data);
}
