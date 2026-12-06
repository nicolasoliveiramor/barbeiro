import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";

export default async function LoginPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-900 via-zinc-800 to-amber-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo e título */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-block mb-4">
            <div className="flex items-center justify-center gap-2">
              <div className="h-12 w-12 rounded-full bg-amber-500 flex items-center justify-center">
                <span className="text-zinc-900 text-xl font-bold">💈</span>
              </div>
            </div>
          </Link>
          <h1 className="text-3xl font-bold text-white mb-2">
            Acesso ao Painel
          </h1>
          <p className="text-zinc-300"> Área exclusiva do barbeiro </p>
        </div>
        {/* Formulário de Login */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <LoginForm />
        </div>
        {/* Rodapé */}
        <p className="text-center text-zinc-400 text-sm mt-6">
          Voltar para o
          <Link
            href="/"
            className="text-amber-400 hover:text-amber-300 font-medium"
          >
            site de agendamentos →
          </Link>
        </p>
      </div>
    </div>
  );
}
