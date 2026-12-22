import { createServerClient } from '@/lib/supabase';
import { NextRequest } from 'next/server';
import { requireSession } from '@/lib/auth/require-session';

export async function GET(request: NextRequest) {
  const unauthorized = requireSession(request);
  if (unauthorized) return unauthorized;

  const supabase = createServerClient();
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .order('priority', { ascending: true });

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json(data);
}

export async function POST(request: NextRequest) {
  const unauthorized = requireSession(request);
  if (unauthorized) return unauthorized;

  const supabase = createServerClient();
  const body = await request.json();

  const { data, error } = await supabase
    .from('jobs')
    .insert(body)
    .select()
    .single();

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json(data, { status: 201 });
}
