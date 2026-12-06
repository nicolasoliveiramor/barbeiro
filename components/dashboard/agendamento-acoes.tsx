"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  confirmarAgendamento,
  cancelarAgendamento,
  concluirAgendamento,
} from "@/lib/actions";
import {
  paraDataISO,
  type FormaPagamento,
  type StatusAgendamento,
} from "@/lib/utils-barbearia";

interface AgendamentoAcoesProps {
  agendamentoId: string;
  status: StatusAgendamento;
  data: string;
}

const formasPagamento: { valor: FormaPagamento; rotulo: string }[] = [
  { valor: "pix", rotulo: "Pix" },
  { valor: "cartao", rotulo: "Cartão" },
  { valor: "dinheiro", rotulo: "Dinheiro" },
];

export function AgendamentoAcoes({
  agendamentoId,
  status,
  data,
}: AgendamentoAcoesProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>("pix");

  // 🛡️ Só pode concluir a partir do dia marcado
  const ehDataFutura = data > paraDataISO(new Date());

  function executarAcao(
    chamarAcao: () => Promise<{ sucesso: boolean; erro?: string }>,
    mensagemDeSucesso: string,
  ) {
    startTransition(async () => {
      const resultado = await chamarAcao();

      if (!resultado.sucesso) {
        toast.error(
          resultado.erro ?? "Não foi possível atualizar o agendamento",
        );
        return;
      }

      toast.success(mensagemDeSucesso);
      router.refresh();
    });
  }

  function handleConfirmar() {
    executarAcao(
      () => confirmarAgendamento(agendamentoId),
      "Agendamento confirmado com sucesso",
    );
  }

  function handleCancelar() {
    executarAcao(
      () => cancelarAgendamento(agendamentoId),
      "Agendamento cancelado com sucesso",
    );
  }

  function handleConcluir() {
    executarAcao(
      () => concluirAgendamento({ agendamentoId, formaPagamento }),
      "Atendimento concluído e receita registrada!",
    );
  }

  if (status === "concluido" || status === "cancelado") {
    return null;
  }

  if (status === "pendente") {
    return (
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={handleConfirmar} disabled={isPending}>
          Confirmar
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={handleCancelar}
          disabled={isPending}
        >
          Cancelar
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {ehDataFutura ? (
        <span className="text-xs text-muted-foreground">
          Concluir só no dia marcado
        </span>
      ) : (
        <>
          <select
            value={formaPagamento}
            onChange={(evento) =>
              setFormaPagamento(evento.target.value as FormaPagamento)
            }
            disabled={isPending}
            className="h-7 rounded-md border border-border bg-background px-2 text-sm outline-none focus-visible:border-ring"
          >
            {formasPagamento.map((forma) => (
              <option key={forma.valor} value={forma.valor}>
                {forma.rotulo}
              </option>
            ))}
          </select>

          <Button size="sm" onClick={handleConcluir} disabled={isPending}>
            Concluir
          </Button>
        </>
      )}

      <Button
        size="sm"
        variant="outline"
        onClick={handleCancelar}
        disabled={isPending}
      >
        Cancelar
      </Button>
    </div>
  );
}
