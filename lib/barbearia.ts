// Camada de dados da barbearia.
// Estes dados são de demonstração (seed). Na próxima etapa serão substituídos
// por consultas a um banco de dados real quando a integração estiver conectada.
import { createClient } from "@supabase/supabase-js";
import {
  Servico,
  Cliente,
  Agendamento,
  Transacao,
  paraDataISO,
  paraHoraLocal,
} from "./utils-barbearia";

export async function getServicos(): Promise<Servico[]> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  const { data: servicos, error } = await supabase
    .from("servicos")
    .select("*")
    .eq("ativo", true)
    .order("ordem_exibicao", { ascending: true });

  if (error) {
    console.error("❌ Erro buscar servicos:", error);
    return [];
  }

  return servicos.map((s) => ({
    id: s.id,
    nome: s.nome,
    descricao: s.descricao,
    duracaoMin: s.duracao_minutos,
    preco: s.preco,
    custo: s.custo,
  }));
}

export async function getClientes(): Promise<Cliente[]> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  const { data: clientes, error } = await supabase
    .from("clientes")
    .select("*")
    .order("nome", { ascending: true });

  if (error) {
    console.error("❌ Erro buscar clientes:", error);
    return [];
  }

  const { data: agendamentos } = await supabase
    .from("agendamentos")
    .select("cliente_id, data_hora, servico_id")
    .order("data_hora", { ascending: false });

  const { data: servicos } = await supabase.from("servicos").select("id, nome");

  const nomeServicoPorId = new Map<string, string>();
  for (const s of servicos ?? []) {
    nomeServicoPorId.set(s.id, s.nome);
  }

  const ultimoServicoPorCliente = new Map<string, string>();
  for (const a of agendamentos ?? []) {
    if (!ultimoServicoPorCliente.has(a.cliente_id)) {
      ultimoServicoPorCliente.set(
        a.cliente_id,
        nomeServicoPorId.get(a.servico_id) ?? "",
      );
    }
  }

  return clientes.map((c) => ({
    id: c.id,
    nome: c.nome,
    telefone: c.telefone,
    observacao: c.observacao,
    totalVisitas: c.total_visitas,
    totalGasto: c.total_gasto,
    ultimoServico: ultimoServicoPorCliente.get(c.id),
    criadoEm: paraDataISO(c.created_at),
  }));
}

export async function getAgendamentos(): Promise<Agendamento[]> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  const { data: agendamentos, error } = await supabase
    .from("agendamentos")
    .select(
      `*,
      cliente:clientes(id, nome, telefone, observacao, total_visitas, total_gasto),
      servico:servicos(id, nome, descricao, duracao_minutos, preco, custo)
    `,
    )
    .order("data_hora", { ascending: true });

  if (error) {
    console.error("❌ Erro buscar agendamentos:", error);
    return [];
  }

  return agendamentos.map((a) => {
    const dataStr = paraDataISO(a.data_hora);
    const horaStr = paraHoraLocal(a.data_hora);

    return {
      id: a.id,
      cliente: {
        id: a.cliente.id,
        nome: a.cliente.nome,
        telefone: a.cliente.telefone,
        observacao: a.cliente.observacao,
        totalVisitas: a.cliente.total_visitas,
        totalGasto: a.cliente.total_gasto,
      },
      servico: {
        id: a.servico.id,
        nome: a.servico.nome,
        descricao: a.servico.descricao,
        duracaoMin: a.servico.duracao_minutos,
        preco: a.servico.preco,
        custo: a.servico.custo,
      },
      data: dataStr,
      hora: horaStr,
      status: a.status,
      valor: a.servico.preco,
    };
  });
}

export async function getTransacoes(): Promise<Transacao[]> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  const { data: transacoes, error } = await supabase
    .from("transacoes")
    .select("*")
    .order("data_transacao", { ascending: false });

  if (error) {
    console.error("❌ Erro buscar transacoes:", error);
    return [];
  }

  return transacoes.map((t) => ({
    id: t.id,
    descricao: t.descricao,
    tipo: t.tipo,
    valor: t.valor,
    formaPagamento: t.forma_pagamento,
    data: paraDataISO(t.data_transacao),
    agendamentoId: t.agendamento_id,
    clienteId: t.cliente_id,
  }));
}

export async function getDashboardData() {
  const [servicos, clientes, agendamentos, transacoes] = await Promise.all([
    getServicos(),
    getClientes(),
    getAgendamentos(),
    getTransacoes(),
  ]);

  return {
    servicos,
    clientes,
    agendamentos,
    transacoes,
  };
}

export async function getHorariosOcupados(data: string): Promise<string[]> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  // ⏰ Filtra o dia inteiro no fuso da barbearia (UTC-3)
  const inicio = `${data}T00:00:00-03:00`;
  const fim = `${data}T23:59:59-03:00`;

  const { data: agendamentos, error } = await supabase
    .from("agendamentos")
    .select("data_hora")
    .gte("data_hora", inicio)
    .lte("data_hora", fim)
    .neq("status", "cancelado");

  if (error) {
    console.error("❌ Erro buscar horários ocupados:", error);
    return [];
  }

  // 🔁 Set remove duplicados (caso existam dois no mesmo horário)
  const horas = agendamentos.map((a) => paraHoraLocal(a.data_hora));

  return [...new Set(horas)];
}

export async function existeConflitoDeHorario(
  data: string,
  hora: string,
  duracaoMin: number,
): Promise<boolean> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  const inicioDoDia = `${data}T00:00:00-03:00`;
  const fimDoDia = `${data}T23:59:59-03:00`;

  const { data: agendamentos, error } = await supabase
    .from("agendamentos")
    .select("data_hora, servico_id")
    .gte("data_hora", inicioDoDia)
    .lte("data_hora", fimDoDia)
    .neq("status", "cancelado");

  if (error) {
    console.error("❌ Erro ao verificar conflitos:", error);
    // 🛡️ Em dúvida, é mais seguro BLOQUEAR do que deixar passar
    return true;
  }

  const { data: servicos } = await supabase
    .from("servicos")
    .select("id, duracao_minutos");

  const duracaoPorServico = new Map<string, number>();
  for (const s of servicos ?? []) {
    duracaoPorServico.set(s.id, s.duracao_minutos);
  }

  const inicioNovo = new Date(`${data}T${hora}:00-03:00`).getTime();
  const fimNovo = inicioNovo + duracaoMin * 60 * 1000;

  return (agendamentos ?? []).some((a) => {
    const duracao = duracaoPorServico.get(a.servico_id) ?? 0;
    const inicioExistente = new Date(a.data_hora).getTime();
    const fimExistente = inicioExistente + duracao * 60 * 1000;

    // 🎯 Sobreposição de intervalos: [novo] x [existente]
    return inicioNovo < fimExistente && inicioExistente < fimNovo;
  });
}
