import { getServicos } from "@/lib/barbearia";
import { ServicosTable } from "@/components/dashboard/servicos-table";

export default async function ServicosPage() {
  const servicos = await getServicos();

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-8">
        <h1 className="font-display text-3xl font-bold uppercase tracking-tight">
          Serviços
        </h1>
        <p className="mt-1 text-muted-foreground">
          Preços, duração e custo por serviço. O custo entra como despesa
          automaticamente quando o atendimento é concluído.
        </p>
      </header>

      <ServicosTable servicos={servicos} />
    </div>
  );
}