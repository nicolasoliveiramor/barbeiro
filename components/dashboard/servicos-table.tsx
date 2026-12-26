"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pencil, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { atualizarServico, type AtualizarServicoInput } from "@/lib/actions";
import { type Servico, formatarBRL } from "@/lib/utils-barbearia";

type Rascunho = {
  nome: string;
  preco: string;
  duracaoMinutos: string;
  custo: string;
};

export function ServicosTable({ servicos }: { servicos: Servico[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [rascunho, setRascunho] = useState<Rascunho | null>(null);

  function comecarEdicao(s: Servico) {
    setEditandoId(s.id);
    setRascunho({
      nome: s.nome,
      preco: String(s.preco),
      duracaoMinutos: String(s.duracaoMin),
      custo: String(s.custo),
    });
  }

  function cancelar() {
    setEditandoId(null);
    setRascunho(null);
  }

  function salvar(id: string) {
    if (!rascunho) return;

    const dados: AtualizarServicoInput = {
      id,
      nome: rascunho.nome.trim(),
      preco: Number(rascunho.preco.replace(",", ".")),
      duracaoMinutos: Number(rascunho.duracaoMinutos),
      custo: Number(rascunho.custo.replace(",", ".")),
    };

    startTransition(async () => {
      const resultado = await atualizarServico(dados);

      if (!resultado.sucesso) {
        toast.error(resultado.erro ?? "Erro ao atualizar serviço.");
        return;
      }

      toast.success("Serviço atualizado!");
      cancelar();
      router.refresh();
    });
  }

  return (
    <Card className="border-border/60 bg-card p-0">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Serviço</TableHead>
            <TableHead>Duração</TableHead>
            <TableHead className="text-right">Preço</TableHead>
            <TableHead className="text-right">Custo</TableHead>
            <TableHead className="w-28 text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {servicos.map((s) => {
            const editando = editandoId === s.id && rascunho !== null;

            return (
              <TableRow key={s.id} className="hover:bg-transparent">
                <TableCell>
                  {editando ? (
                    <Input
                      value={rascunho!.nome}
                      onChange={(e) =>
                        setRascunho({ ...rascunho!, nome: e.target.value })
                      }
                      disabled={isPending}
                      aria-label="Nome do serviço"
                    />
                  ) : (
                    <span className="font-medium">{s.nome}</span>
                  )}
                </TableCell>

                <TableCell className="text-muted-foreground">
                  {editando ? (
                    <Input
                      type="number"
                      min={1}
                      value={rascunho!.duracaoMinutos}
                      onChange={(e) =>
                        setRascunho({
                          ...rascunho!,
                          duracaoMinutos: e.target.value,
                        })
                      }
                      disabled={isPending}
                      aria-label="Duração em minutos"
                    />
                  ) : (
                    `${s.duracaoMin} min`
                  )}
                </TableCell>

                <TableCell className="text-right">
                  {editando ? (
                    <Input
                      type="text"
                      inputMode="decimal"
                      value={rascunho!.preco}
                      onChange={(e) =>
                        setRascunho({ ...rascunho!, preco: e.target.value })
                      }
                      disabled={isPending}
                      aria-label="Preço em reais"
                      className="text-right"
                    />
                  ) : (
                    formatarBRL(s.preco)
                  )}
                </TableCell>

                <TableCell className="text-right">
                  {editando ? (
                    <Input
                      type="text"
                      inputMode="decimal"
                      value={rascunho!.custo}
                      onChange={(e) =>
                        setRascunho({ ...rascunho!, custo: e.target.value })
                      }
                      disabled={isPending}
                      aria-label="Custo em reais"
                      className="text-right"
                    />
                  ) : (
                    <span className="text-muted-foreground">
                      {formatarBRL(s.custo)}
                    </span>
                  )}
                </TableCell>

                <TableCell className="text-right">
                  {editando ? (
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        onClick={() => salvar(s.id)}
                        disabled={isPending}
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={cancelar}
                        disabled={isPending}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => comecarEdicao(s)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}