export type SseConnectionRegistry = {

  register: (close: () => void) => () => void;

  closeAll: () => number;
  size: () => number;
};

export const createSseConnectionRegistry = (): SseConnectionRegistry => {
  const connections = new Set<{ close: () => void }>();
  let closed = false;

  const register = (close: () => void): (() => void) => {
    if (closed) {
      close();
      return () => {};
    }

    const entry = { close };
    connections.add(entry);

    return () => {
      connections.delete(entry);
    };
  };

  const closeAll = (): number => {
    closed = true;
    const openConnections = [...connections];
    connections.clear();

    for (const connection of openConnections) {
      try {
        connection.close();
      } catch {
        continue;
      }
    }

    return openConnections.length;
  };

  const size = (): number => connections.size;

  return { register, closeAll, size };
};
