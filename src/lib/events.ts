export interface DomainEvent {
  type: string;
  entity: string;
  entityId?: string;
  actorId?: string;
  occurredAt: string;
  clientMutationId?: string;
  payload?: Record<string, unknown>;
}

export function publish(event: Omit<DomainEvent, "occurredAt"> & { occurredAt?: string }): DomainEvent {
  const full: DomainEvent = { ...event, occurredAt: event.occurredAt ?? new Date().toISOString() };
  // Realtime seam: currently a logged no-op. Swap for SSE/WebSocket fan-out later
  // without touching services or routes.
  if (process.env.NODE_ENV !== "production") {
    console.debug("[event]", full.type, full.entity, full.entityId ?? "");
  }
  return full;
}
