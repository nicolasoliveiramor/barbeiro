// middleware.ts - 🛡️ GUARDA DE SEGURANÇA DO DASHBOARD!
// Roda EM TODA requisição. Bloqueia quem não está logado!
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  // 1. Cria o cliente do Supabase para ler os cookies de sessão
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({ name, value, ...options });
          response = NextResponse.next({ request });
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: "", ...options });
          response = NextResponse.next({ request });
          response.cookies.set({ name, value: "", ...options });
        },
      },
    },
  );

  // 2. Verifica se o usuário barbeiro ESTÁ LOGADO (chama getUser do Supabase!)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  //3. 🚫 REGRA 1: SE TENTAR ACESSAR /dashboard SEM ESTAR LOGADO → JOGA NO LOGIN!
  if (request.nextUrl.pathname.startsWith("/dashboard") && !user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (request.nextUrl.pathname === "/login" && user) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // 5. ✅ Tudo certo! Deixa passar!
  return response;
}

// 🎯 CONFIGURA QUAIS ROTAS O MIDDLEWARE VAI FISCALIZAR!
export const config = {
  matcher: ["/dashboard/:path*", "/login"],
};
