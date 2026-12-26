"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { removerDespesa } from "@/lib/actions";

export function RemoverDespesa({ id }: { id: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleRemover() {
    startTransition(async () => {
      const resultado = await removerDespesa(id);

      if (!resultado.sucesso) {
        toast.error(resultado.erro ?? "Erro ao remover despesa.");
        return;
      }

      toast.success("Despesa removida!");
      router.refresh();
    });
  }

  return (
    <Button
      size="sm"
      variant="ghost"
      onClick={handleRemover}
      disabled={isPending}
      aria-label="Remover despesa"
      className="text-muted-foreground hover:text-destructive"
    >
      <Trash2 className="h-4 w-4" />
    </Button>
  );
}