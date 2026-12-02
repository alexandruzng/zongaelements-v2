/* =========================================================
   ZongaElements · MCP (conecta Claude con tu cuenta)
   Finanzas y Calendario de Beneficio.

   Claude entra con OAuth (Supabase Auth) y cada petición usa el token
   de la persona, así que las reglas RLS siguen mandando.
   Antes de desplegar: ejecutar supabase/mcp.sql.

   Despliegue: supabase functions deploy mcp --no-verify-jwt
   ========================================================= */
import { handler } from "./app.ts";

Deno.serve(handler);
