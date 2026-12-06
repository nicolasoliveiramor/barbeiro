"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const router = useRouter();

  const supabase = createClient();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setCarregando(true);
    setErro("");

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        throw new Error(error.message);
      }

      sessionStorage.setItem("barbeiro_sessao_ativa", "true");

      router.refresh();
      router.push("/dashboard");
    } catch (err: any) {
      console.error("❌ Erro no login:", err);
      setErro("Email ou senha incorretos! Tente novamente.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <form onSubmit={handleLogin} className="space-y-5">
      {/* Campo Email */}
      <div className="space-y-2">
        <Label htmlFor="email" className="text-zinc-700 font-medium">
          Email
        </Label>
        <Input
          id="email"
          type="email"
          placeholder="barbeiro@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="h-12"
        />
      </div>
      {/* Campo Senha */}
      <div className="space-y-2">
        <Label htmlFor="password" className="text-zinc-700 font-medium">
          Senha
        </Label>
        <Input
          id="password"
          type="password"
          placeholder="••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="h-12"
        />
      </div>
      {/* Mensagem de erro */}
      {erro && (
        <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-200">
          ⚠️ {erro}
        </div>
      )}
      {/* Botão Entrar */}
      <Button
        type="submit"
        disabled={carregando}
        className="w-full h-12 bg-amber-500 hover:bg-amber-600 text-zinc-900 font-bold text-lg rounded-xl transition-all"
      >
        {carregando ? (
          <>
            <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Entrando...
          </>
        ) : (
          "Entrar no Painel"
        )}
      </Button>
    </form>
  );
}
