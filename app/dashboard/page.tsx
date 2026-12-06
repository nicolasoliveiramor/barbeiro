import {
  Wallet,
  CalendarDays,
  Users,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import {
  resumoFinanceiro,
  formatarBRL,
  paraDataISO,
  type Transacao,
} from "@/lib/utils-barbearia";
import { getDashboardData } from "@/lib/barbearia";

export default async function DashboardPage() {
  const { clientes, agendamentos, transacoes } = await getDashboardData();

  const hojeISO = paraDataISO(new Date());

  const agendamentosHoje = agendamentos.filter((a) => a.data === hojeISO);
  const transacoesHoje = transacoes.filter((t) => t.data === hojeISO);

  const { receita, lucro } = resumoFinanceiro(transacoesHoje);
  const totalHoje = agendamentosHoje.length;
  const concluidos = agendamentosHoje.filter(
    (a) => a.status === "concluido",
  ).length;
  const receitasArray = transacoesHoje.filter((t) => t.tipo === "receita");
  const ticketMedio =
    receitasArray.length > 0 ? receita / receitasArray.length : 0;

  const proximos = agendamentosHoje
    .filter((a) => a.status === "confirmado" || a.status === "pendente")
    .sort((a, b) => a.hora.localeCompare(b.hora));

  const clientePorId = (id: string) => clientes.find((c) => c.id === id);

  const movimentacoes = [...transacoesHoje]
    .sort((a, b) => b.data.localeCompare(a.data))
    .slice(0, 6);

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-8">
        <h1 className="font-display text-3xl font-bold uppercase tracking-tight">
          Visão geral
        </h1>
        <p className="mt-1 text-muted-foreground">
          Resumo do movimento de hoje,
          {new Date().toLocaleDateString("pt-BR", {
            weekday: "long",
            day: "2-digit",
            month: "long",
          })}
          .
        </p>
      </header>
      {/* 4 CARDS DO TOPO */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          titulo="Faturamento de hoje"
          valor={formatarBRL(receita)}
          icone={Wallet}
          detalhe={` Lucro líquido ${formatarBRL(lucro)}`}
          tom="positivo"
        />
        <StatCard
          titulo="Agendamentos hoje"
          valor={String(totalHoje)}
          icone={CalendarDays}
          detalhe={`${concluidos} concluídos · ${totalHoje - concluidos} restantes `}
        />
        <StatCard
          titulo="Clientes cadastrados"
          valor={String(clientes.length)}
          icone={Users}
          detalhe="Base de clientes ativa"
        />
        <StatCard
          titulo="Ticket médio"
          valor={formatarBRL(ticketMedio)}
          icone={TrendingUp}
          detalhe="Por atendimento"
        />
      </div>
      {/* BLOCOS PRINCIPAIS */}
      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        {/* PRÓXIMOS ATENDIMENTOS */}
        <Card className="border-border/60 bg-card p-6 lg:col-span-3">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold uppercase tracking-wide">
              Próximos atendimentos
            </h2>
            <span className="text-sm text-muted-foreground">
              {proximos.length} na fila
            </span>
          </div>
          <ul className="flex flex-col divide-y divide-border/60">
            {proximos.length === 0 ? (
              <li className="py-8 text-center text-muted-foreground">
                Nenhum agendamento no momento!
              </li>
            ) : (
              proximos.map((a) => (
                <li key={a.id} className="flex items-center gap-4 py-3">
                  <span className="w-14 shrink-0 font-display text-lg font-semibold text-primary">
                    {a.hora}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{a.cliente.nome}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {a.servico.nome} · {a.servico.duracaoMin} min
                    </p>
                  </div>
                  <StatusBadge status={a.status} />
                </li>
              ))
            )}
          </ul>
        </Card>
        {/* MOVIMENTAÇÕES DO DIA */}
        <Card className="border-border/60 bg-card p-6 lg:col-span-2">
          <h2 className="mb-5 font-display text-lg font-semibold uppercase tracking-wide">
            Movimentações do dia
          </h2>
          <ul className="flex flex-col divide-y divide-border/60">
            {movimentacoes.length === 0 ? (
              <li className="py-8 text-center text-muted-foreground">
                Nenhuma movimentação ainda!
              </li>
            ) : (
              movimentacoes.map((t: Transacao) => (
                <li key={t.id} className="flex items-center gap-3 py-3">
                  <span
                    className={
                      t.tipo === "receita"
                        ? " flex h-8 w-8 items-center justify-center rounded-full bg-primary / 10 text-primary "
                        : " flex h-8 w-8 items-center justify-center rounded-full bg-destructive / 10 text-destructive "
                    }
                  >
                    {t.tipo === "receita" ? (
                      <ArrowUpRight className="h-4 w-4" />
                    ) : (
                      <ArrowDownRight className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {t.descricao}
                    </p>
                    {t.clienteId ? (
                      (() => {
                        const cli = clientePorId(t.clienteId);
                        return cli ? (
                          <p className="truncate text-xs text-muted-foreground">
                            {cli.nome}
                          </p>
                        ) : (
                          <p className="truncate text-xs text-muted-foreground">
                            Despesa
                          </p>
                        );
                      })()
                    ) : (
                      <p className="truncate text-xs text-muted-foreground">
                        Despesa
                      </p>
                    )}
                  </div>
                  <span
                    className={
                      t.tipo === "receita"
                        ? " font-medium text-primary "
                        : " font-medium text-destructive "
                    }
                  >
                    {t.tipo === "receita" ? "+" : "−"}
                    {formatarBRL(t.valor)}
                  </span>
                </li>
              ))
            )}
          </ul>
        </Card>
      </div>
    </div>
  );
}
