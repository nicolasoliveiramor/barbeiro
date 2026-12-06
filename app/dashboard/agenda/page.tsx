import Link from "next/link";

import { CalendarDays, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { AgendamentoAcoes } from "@/components/dashboard/agendamento-acoes";
import { getAgendamentos } from "@/lib/barbearia";
import {
  horariosDisponiveis,
  formatarBRL,
  paraDataISO,
  paraDataLonga,
  somarDias,
  diaDeFuncionamento,
} from "@/lib/utils-barbearia";

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ data?: string }>;
}) {
  const { data } = await searchParams;

  const hojeISO = paraDataISO(new Date());
  const dataSelecionada = /^\d{4}-\d{2}-\d{2}$/.test(data ?? "")
    ? (data as string)
    : hojeISO;

  const agendamentos = await getAgendamentos();
  const doDia = agendamentos.filter((a) => a.data === dataSelecionada);

  const ordenados = [...doDia].sort((a, b) => a.hora.localeCompare(b.hora));
  const ocupados = new Set(
    ordenados.filter((a) => a.status !== "cancelado").map((a) => a.hora),
  );
  const diaAberto = diaDeFuncionamento(dataSelecionada);
  const livres = diaAberto
    ? horariosDisponiveis.filter((h) => !ocupados.has(h))
    : [];

  const diaAnterior = somarDias(dataSelecionada, -1);
  const diaSeguinte = somarDias(dataSelecionada, 1);
  const ehHoje = dataSelecionada === hojeISO;

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold uppercase tracking-tight">
            Agenda
          </h1>
          <p className="mt-1 flex items-center gap-2 text-muted-foreground">
            <CalendarDays className="h-4 w-4 text-primary" />
            <span className="capitalize">{paraDataLonga(dataSelecionada)}</span>
            {ehHoje && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                Hoje
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1">
            <Button
              render={<Link href={`/dashboard/agenda?data=${diaAnterior}`} />}
              nativeButton={false}
              variant="outline"
              size="icon-sm"
              aria-label="Dia anterior"
            >
              <ChevronLeft />
            </Button>
            <Button
              render={<Link href="/dashboard/agenda" />}
              nativeButton={false}
              variant="outline"
              size="sm"
            >
              Hoje
            </Button>
            <Button
              render={<Link href={`/dashboard/agenda?data=${diaSeguinte}`} />}
              nativeButton={false}
              variant="outline"
              size="icon-sm"
              aria-label="Próximo dia"
            >
              <ChevronRight />
            </Button>
          </div>

          <div className="flex gap-3 text-sm">
            <span className="rounded-md border border-border/60 bg-card px-3 py-1.5">
              {ordenados.length} agendados
            </span>
            <span className="rounded-md border border-border/60 bg-card px-3 py-1.5 text-muted-foreground">
              {diaAberto ? `${livres.length} horários livres` : "Fechado"}
            </span>
          </div>
        </div>
      </header>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border/60 bg-card p-0 lg:col-span-2">
          <ul className="flex flex-col divide-y divide-border/60">
            {ordenados.length === 0 ? (
              <li className="p-6 text-center text-muted-foreground">
                Nenhum agendamento para este dia.
              </li>
            ) : (
              ordenados.map((a) => (
                <li key={a.id} className="flex items-center gap-4 p-4 sm:px-6">
                  <div className="flex w-16 shrink-0 flex-col items-center">
                    <span className="font-display text-xl font-bold text-primary">
                      {a.hora}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {a.servico.duracaoMin}min
                    </span>
                  </div>
                  <div className="h-10 w-px bg-border/60" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{a.cliente.nome}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {a.servico.nome}
                    </p>
                  </div>
                  <span className="hidden font-display font-semibold sm:block">
                    {formatarBRL(a.servico.preco)}
                  </span>
                  <div className="flex flex-col items-end gap-2">
                    <StatusBadge status={a.status} />
                    <AgendamentoAcoes
                      agendamentoId={a.id}
                      status={a.status}
                      data={a.data}
                    />
                  </div>
                </li>
              ))
            )}
          </ul>
        </Card>
        <Card className="h-fit border-border/60 bg-card p-6">
          <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold uppercase tracking-wide">
            <Clock className="h-4 w-4 text-primary" /> Horários livres
          </h2>
          {!diaAberto ? (
            <p className="text-sm text-muted-foreground">
              Barbearia fechada neste dia.
            </p>
          ) : livres.length > 0 ? (
            <div className="grid grid-cols-3 gap-2">
              {livres.map((h) => (
                <span
                  key={h}
                  className="rounded-md border border-border/60 py-2 text-center text-sm text-muted-foreground"
                >
                  {h}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Agenda lotada neste dia.
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}
