"use server";

import { createClient } from "@supabase/supabase-js";
import { createClient as createServerSupabase } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  horariosDisponiveis,
  diaDeFuncionamento,
  horarioJaPassou,
  servicoTerminaNoExpediente,
  paraDataISO,
  type FormaPagamento,
} from "@/lib/utils-barbearia";
import { getHorariosOcupados, existeConflitoDeHorario } from "@/lib/barbearia";

export interface CriarAgendamentoInput {
  nomeCliente: string;
  telefoneCliente: string;
  observacaoCliente?: string;
  servicoId: string;
  data: string;
  hora: string;
  observacaoAgendamento?: string;
}

export interface ConcluirAgendamentoInput {
  agendamentoId: string;
  formaPagamento: FormaPagamento;
}

export interface CriarDespesaInput {
  descricao: string;
  valor: number;
  formaPagamento?: FormaPagamento;
}

export interface AtualizarServicoInput {
  id: string;
  nome: string;
  preco: number;
  duracaoMinutos: number;
  custo: number;
}

export async function criarAgendamento(
  input: CriarAgendamentoInput,
): Promise<{ sucesso: boolean; erro?: string; agendamentoId?: string }> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  try {
    // 🛡️ 1) Formato dos campos
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.data)) {
      return { sucesso: false, erro: "Data inválida." };
    }
    if (!horariosDisponiveis.includes(input.hora)) {
      return { sucesso: false, erro: "Horário inválido." };
    }

    // 🛡️ 2) Regras de expediente
    if (!diaDeFuncionamento(input.data)) {
      return {
        sucesso: false,
        erro: "Não atendemos neste dia. Escolha de terça a sábado.",
      };
    }

    // 🛡️ 2.5) Não permite datas no passado
    const hoje = paraDataISO(new Date());
    if (input.data < hoje) {
      return {
        sucesso: false,
        erro: "Não é possível agendar para uma data passada.",
      };
    }

    if (horarioJaPassou(input.data, input.hora)) {
      return {
        sucesso: false,
        erro: "Esse horário já passou. Escolha um horário futuro.",
      };
    }

    // 🛡️ 3) O serviço existe? (precisamos da duração dele)
    const { data: servico, error: erroServico } = await supabase
      .from("servicos")
      .select("duracao_minutos")
      .eq("id", input.servicoId)
      .eq("ativo", true)
      .maybeSingle();

    if (erroServico || !servico) {
      return {
        sucesso: false,
        erro: "Serviço indisponível.",
      };
    }

    if (!servicoTerminaNoExpediente(input.hora, servico.duracao_minutos)) {
      return {
        sucesso: false,
        erro: "Esse serviço não termina dentro do horário de funcionamento",
      };
    }

    // 🛡️ 4) Conflito de horário (considera a DURAÇÃO!)
    const temConflito = await existeConflitoDeHorario(
      input.data,
      input.hora,
      servico.duracao_minutos,
    );

    if (temConflito) {
      return {
        sucesso: false,
        erro: "⚠️ Esse horário já está ocupado. Escolha outro horário.",
      };
    }

    const { data: clienteExistente } = await supabase
      .from("clientes")
      .select("id")
      .eq("telefone", input.telefoneCliente)
      .maybeSingle();

    let clienteId: string;

    if (clienteExistente) {
      clienteId = clienteExistente.id;
    } else {
      const { data: novoCliente, error: erroCliente } = await supabase
        .from("clientes")
        .insert({
          nome: input.nomeCliente,
          telefone: input.telefoneCliente,
          observacao: input.observacaoCliente || null,
          total_visitas: 0,
          total_gasto: 0,
        })
        .select("id")
        .single();

      if (erroCliente || !novoCliente) {
        console.error(
          "❌ Erro real do Supabase ao cadastrar cliente:",
          erroCliente,
        );
        throw new Error("Erro ao cadastrar cliente. Tente novamente!");
      }
      clienteId = novoCliente.id;
    }

    const dataHoraISO = `${input.data}T${input.hora}:00-03:00`;

    const { data: novoAgendamento, error: erroAgendamento } = await supabase
      .from("agendamentos")
      .insert({
        cliente_id: clienteId,
        servico_id: input.servicoId,
        data_hora: dataHoraISO,
        status: "pendente",
        observacao: input.observacaoAgendamento || null,
      })
      .select("id")
      .single();

    if (erroAgendamento) {
      if (erroAgendamento.code === "23505") {
        return {
          sucesso: false,
          erro: "⚠️ Esse horário já foi reservado! Por favor escolha outro horário.",
        };
      }
      throw new Error("Erro ao criar agendamento. Tente novamente!");
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/agenda");

    return {
      sucesso: true,
      agendamentoId: novoAgendamento.id,
    };
  } catch (err: any) {
    console.error("❌ Erro ao criar agendamento:", err);
    return {
      sucesso: false,
      erro: err.message || "Erro inesperado ao criar agendamento.",
    };
  }
}

export async function logout() {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function confirmarAgendamento(
  agendamentoId: string,
): Promise<{ sucesso: boolean; erro?: string }> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  try {
    const { error } = await supabase
      .from("agendamentos")
      .update({ status: "confirmado" })
      .eq("id", agendamentoId);

    if (error) {
      throw new Error("Erro ao confirmar agendamento.");
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/agenda");
    return { sucesso: true };
  } catch (err: any) {
    console.error("Erro ao confirmar agendamento:", err);
    return {
      sucesso: false,
      erro: err.message || "Erro inesperado ao confirmar agendamento.",
    };
  }
}

export async function concluirAgendamento(
  input: ConcluirAgendamentoInput,
): Promise<{ sucesso: boolean; erro?: string }> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  try {
    const { data, error } = await supabase.rpc("concluir_atendimento", {
      agendamento_id_input: input.agendamentoId,
      forma_pagamento_input: input.formaPagamento,
    });

    if (error) {
      throw new Error("Erro ao concluir agendamento.");
    }

    if (!data?.sucesso) {
      return {
        sucesso: false,
        erro: data?.erro || "Não foi possível concluir o atendimento.",
      };
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/agenda");
    revalidatePath("/dashboard/clientes");
    revalidatePath("/dashboard/financeiro");

    return { sucesso: true };
  } catch (err: any) {
    console.error("❌ Erro ao concluir agendamento:", err);
    return {
      sucesso: false,
      erro: err.message || "Erro inesperado ao concluir agendamento.",
    };
  }
}

export async function cancelarAgendamento(
  agendamentoId: string,
): Promise<{ sucesso: boolean; erro?: string }> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  try {
    const { error } = await supabase
      .from("agendamentos")
      .update({ status: "cancelado" })
      .eq("id", agendamentoId);

    if (error) {
      throw new Error("Erro ao cancelar agendamento.");
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/agenda");

    return { sucesso: true };
  } catch (err: any) {
    console.error("Erro ao cancelar agendamento:", err);
    return {
      sucesso: false,
      erro: err.message || "Erro inesperado ao cancelar agendamento.",
    };
  }
}

export async function buscarHorariosOcupados(data: string): Promise<string[]> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
    return [];
  }

  return await getHorariosOcupados(data);
}

export async function criarDespesa(
  input: CriarDespesaInput,
): Promise<{ sucesso: boolean; erro?: string }> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  try {
    // 🛡️ Validações
    if (!input.descricao.trim()) {
      return {
        sucesso: false,
        erro: "Informe uma descrição para a despesa.",
      };
    }
    if (!input.valor || input.valor <= 0) {
      return {
        sucesso: false,
        erro: "O valor da despesa deve ser maior que zero.",
      };
    }

    const agora = new Date().toISOString();

    const { error } = await supabase.from("transacoes").insert({
      descricao: input.descricao.trim(),
      tipo: "despesa",
      valor: input.valor,
      forma_pagamento: input.formaPagamento || null,
      data_transacao: agora,
      agendamento_id: null,
      cliente_id: null,
    });

    if (error) {
      throw new Error("Erro ao lançar despesa.");
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/financeiro");

    return { sucesso: true };
  } catch (err: any) {
    console.error("❌ Erro ao criar despesa:", err);
    return {
      sucesso: false,
      erro: err.message || "Erro inesperado ao lançar despesa.",
    };
  }
}

export async function atualizarServico(
  input: AtualizarServicoInput,
): Promise<{ sucesso: boolean; erro?: string }> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  try {
    // 🛡️ Validações (a lição daquela revisão lá atrás!)

    if (!input.id) {
      return {
        sucesso: false,
        erro: "Serviço inválido.",
      };
    }
    if (!input.nome.trim()) {
      return {
        sucesso: false,
        erro: "Informe o nome do serviço.",
      };
    }
    if (!Number.isFinite(input.preco) || input.preco < 0) {
      return {
        sucesso: false,
        erro: "Preço inválido.",
      };
    }
    if (!Number.isInteger(input.duracaoMinutos) || input.duracaoMinutos <= 0) {
      return {
        sucesso: false,
        erro: "Duração inválida.",
      };
    }
    if (!Number.isFinite(input.custo) || input.custo < 0) {
      return {
        sucesso: false,
        erro: "Custo inválido.",
      };
    }

    const { error } = await supabase
      .from("servicos")
      .update({
        nome: input.nome.trim(),
        preco: input.preco,
        duracao_minutos: input.duracaoMinutos,
        custo: input.custo,
      })
      .eq("id", input.id);

    if (error) {
      throw new Error("Erro ao atualizar serviço.");
    }

    revalidatePath("/dashboard/servicos");
    revalidatePath("/dashboard");
    revalidatePath("/");

    return { sucesso: true };
  } catch (err: any) {
    console.error("❌ Erro ao atualizar serviço:", err);
    return {
      sucesso: false,
      erro: err.message || "Erro inesperado ao atualizar serviço.",
    };
  }
}

export async function removerDespesa(
  id: string,
): Promise<{ sucesso: boolean; erro?: string }> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  try {
    if (!id) {
      return {
        sucesso: false,
        erro: "Despesa inválida.",
      };
    }

    // 🛡️ Regra: só despesa MANUAL (sem agendamento) pode sair
    const { data: transacao, error: erroBusca } = await supabase
      .from("transacoes")
      .select("id, tipo, agendamento_id")
      .eq("id", id)
      .single();

    if (erroBusca || !transacao) {
      throw new Error("Erro ao buscar despesa.");
    }

    if (transacao.tipo !== "despesa" || transacao.agendamento_id !== null) {
      return {
        sucesso: false,
        erro: "Só é possível remover despesas lançadas manualmente.",
      };
    }

    const { error } = await supabase.from("transacoes").delete().eq("id", id);

    if (error) {
      throw new Error("Erro ao remover despesa.");
    }

    revalidatePath("/dashboard/financeiro");
    revalidatePath("/dashboard");

    return { sucesso: true };
  } catch (err: any) {
    console.error("❌ Erro ao remover despesa:", err);
    return {
      sucesso: false,
      erro: err.message || "Erro inesperado ao remover despesa.",
    };
  }
}
