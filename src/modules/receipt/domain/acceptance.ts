export function splitAcceptance(delivered: number, accepted: number) {
  if (!Number.isFinite(delivered) || delivered <= 0)
    throw new Error("Quantidade entregue deve ser positiva.");
  if (!Number.isFinite(accepted) || accepted < 0 || accepted > delivered)
    throw new Error("Quantidade aceita fora do intervalo entregue.");
  return {
    accepted,
    rejected: delivered - accepted,
    state:
      accepted === 0
        ? ("REJECTED" as const)
        : accepted === delivered
          ? ("ACCEPTED" as const)
          : ("ACCEPTED_WITH_RESTRICTIONS" as const),
  };
}
