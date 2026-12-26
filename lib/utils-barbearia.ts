// 🧑‍💻 COMPATÍVEL COM CLIENT COMPONENT! (NÃO tem nada de servidor/banco aqui!)

// 1. Tipos (iguais aos originais!)
export type Servico = {
  id: string;
  nome: string;
  descricao: string | null;
  duracaoMin: number;
  preco: number;
  custo: number;
};

export type Cliente = {
  id: string;
  nome: string;
  telefone: string;
  observacao?: string;
  totalVisitas: number;
  totalGasto: number;
  ultimoServico?: string;
  criadoEm?: string;
};

export type StatusAgendamento =
  | "pendente"
  | "confirmado"
  | "concluido"
  | "cancelado";

export type Agendamento = {
  id: string;
  cliente: Cliente;
  servico: Servico;
  data: string;
  hora: string;
  status: StatusAgendamento;
  valor: number;
};

export type TipoTransacao = "receita" | "despesa";

export type FormaPagamento = "pix" | "cartao" | "dinheiro";

export type Transacao = {
  id: string;
  descricao: string;
  tipo: TipoTransacao;
  valor: number;
  formaPagamento?: FormaPagamento;
  data: string;
  agendamentoId?: string;
  clienteId?: string;
};

// 2. Horários disponíveis (igual o original!)
export const horariosDisponiveis = [
  "09:00",
  "09:40",
  "10:20",
  "11:00",
  "11:40",
  "13:00",
  "13:40",
  "14:20",
  "15:00",
  "15:40",
  "16:20",
  "17:00",
];

// 3. Helpers compartilhados (iguais aos originais!)
export function formatarBRL(valor: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valor);
}

export function formatarTelefone(telefone: string): string {
  const digitos = telefone.replace(/\D/g, "").slice(0, 11);
  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 7)
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
  if (digitos.length <= 10)
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

export function resumoFinanceiro(transacoes: Transacao[]) {
  const receita = transacoes
    .filter((t) => t.tipo === "receita")
    .reduce((s, t) => s + t.valor, 0);
  const despesa = transacoes
    .filter((t) => t.tipo === "despesa")
    .reduce((s, t) => s + t.valor, 0);
  return {
    receita,
    despesa,
    lucro: receita - despesa,
    totalTransacoes: transacoes.length,
  };
}

export const FUSO_BARBEARIA = "America/Sao_Paulo";

export function paraDataISO(instante: string | Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO_BARBEARIA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(typeof instante === "string" ? new Date(instante) : instante);
}

export function paraHoraLocal(instante: string | Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: FUSO_BARBEARIA,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(typeof instante === "string" ? new Date(instante) : instante);
}

// ➕ Soma (ou subtrai) dias a uma data "AAAA-MM-DD", imune a fuso horário.
export function somarDias(dataISO: string, dias: number): string {
  const [ano, mes, dia] = dataISO.split("-").map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}

// 🗓️ "2026-10-20" vira "terça-feira, 20 de outubro"
export function paraDataLonga(dataISO: string): string {
  const [ano, mes, dia] = dataISO.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: FUSO_BARBEARIA,
    weekday: "long",
    day: "2-digit",
    month: "long",
  }).format(new Date(Date.UTC(ano, mes - 1, dia, 12)));
}

export function diaDeFuncionamento(dataISO: string): boolean {
  const [ano, mes, dia] = dataISO.split("-").map(Number);
  const diaDaSemana = new Date(Date.UTC(ano, mes - 1, dia, 12)).getUTCDay();

  // Terça a sábado
  return diaDaSemana >= 2 && diaDaSemana <= 6;
}

export function horarioJaPassou(
  dataISO: string,
  hora: string,
  agora = new Date(),
): boolean {
  if (dataISO !== paraDataISO(agora)) return false;

  const instanteAgendado = new Date(`${dataISO}T${hora}:00-03:00`);
  return instanteAgendado <= agora;
}

export function servicoTerminaNoExpediente(
  hora: string,
  duracaoMin: number,
): boolean {
  const [horas, minutos] = hora.split(":").map(Number);
  const inicioEmMinutos = horas * 60 + minutos;

  return inicioEmMinutos >= 9 * 60 && inicioEmMinutos + duracaoMin <= 19 * 60;
}