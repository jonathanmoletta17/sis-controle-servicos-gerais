import type { MovementType } from "@prisma/client";

const outbound = new Set<MovementType>([
  "CONSUMPTION",
  "ALLOCATION",
  "TRANSFER_OUT",
  "ADJUSTMENT_OUT",
  "RETURN",
  "LOSS",
]);

export function signedQuantity(type: MovementType, quantity: number) {
  if (!Number.isFinite(quantity) || quantity <= 0)
    throw new Error("Movimento deve ter quantidade positiva.");
  return outbound.has(type) ? -quantity : quantity;
}

export function stockBalance(
  movements: Array<{ type: MovementType; quantity: number }>,
) {
  return movements.reduce(
    (sum, movement) => sum + signedQuantity(movement.type, movement.quantity),
    0,
  );
}
