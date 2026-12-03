import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cliente: SupabaseClient | null = null;

/** Una sola conexión a Supabase para toda la app (pedidos y carta comparten el "tiempo real"). */
export function clienteSupabase(url: string, clave: string): SupabaseClient {
  cliente ??= createClient(url, clave, { auth: { persistSession: false } });
  return cliente;
}
