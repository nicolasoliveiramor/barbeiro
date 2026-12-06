"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { criarDespesa, type CriarDespesaInput } from "@/lib/actions";
import { formatarBRL, type FormaPagamento } from "@/lib/utils-barbearia";

const formasPagamento: { valor: FormaPagamento; rotulo: string }[] = [
  { valor: "pix", rotulo: "Pix" },
  { valor: "cartao", rotulo: "Cartão" },
  { valor: "dinheiro", rotulo: "Dinheiro" },
];

export function LancarDespesa() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>("pix");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const valorNumero = Number(valor.replace(",", "."));

    if (!descricao.trim() || !valorNumero || valorNumero <= 0) {
      toast.error("Preencha a descrição e um valor válido.");
      return;
    }

    const dados: CriarDespesaInput = {
      descricao: descricao.trim(),
      valor: valorNumero,
      formaPagamento,
    };

    startTransition(async () => {
      const resultado = await criarDespesa(dados);

      if (!resultado.sucesso) {
        toast.error(resultado.erro ?? "Erro ao lançar despesa.");
        return;
      }

      toast.success(
        `Despesa de ${formatarBRL(valorNumero)} lançada com sucesso!`,
      );
      setDescricao("");
      setValor("");
      router.refresh();
    });
  }

  return (
    <Card className="border-border/60 bg-card p-6">
      <h2 className="mb-5 font-display text-lg font-semibold uppercase tracking-wide">
        Lançar despesa
      </h2>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="descricao-despesa">Descrição</Label>
          <Input
            id="descricao-despesa"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Ex: Aluguel, lâminas, conta de luz..."
            disabled={isPending}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="valor-despesa">Valor (R$)</Label>
            <Input
              id="valor-despesa"
              type="text"
              inputMode="decimal"
              value={valor}
              onChange={(e) =>
                setValor(e.target.value.replace(/[^0-9.,]/g, ""))
              }
              placeholder="0,00"
              disabled={isPending}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="forma-despesa">Forma de pagamento</Label>
            <select
              id="forma-despesa"
              value={formaPagamento}
              onChange={(e) =>
                setFormaPagamento(e.target.value as FormaPagamento)
              }
              disabled={isPending}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring"
            >
              {formasPagamento.map((f) => (
                <option key={f.valor} value={f.valor}>
                  {f.rotulo}
                </option>
              ))}
            </select>
          </div>
        </div>

        <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" />
          {isPending ? "Lançando..." : "Lançar despesa"}
        </Button>
      </form>
    </Card>
  );
}
