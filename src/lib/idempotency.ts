/**
 * Chave por conteúdo: repetir o mesmo envio reaproveita a chave, e um conteúdo novo ganha outra.
 * `getRandomValues` existe também fora de HTTPS, ao contrário de `randomUUID`.
 */
export function attemptKeys() {
  let last: { content: string; key: string } | undefined;
  return (payload: unknown) => {
    const content = JSON.stringify(payload);
    if (last?.content !== content) {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      last = { content, key: Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("") };
    }
    return last.key;
  };
}
