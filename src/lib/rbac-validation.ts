/** Match the role DTO before submitting metadata. */
export function validRole(slug: string, name: string) {
  return /^[a-z][a-z0-9_-]{0,63}$/.test(slug) && name.trim().length > 0 && name.trim().length <= 100;
}

/** Translate only known errors, without reflecting raw API responses. */
export function mutationMessage(status: number, code?: string, count?: number) {
  if (status === 403) return "Acesso negado. Confira suas permissões.";
  if (status === 404) return "Registro não encontrado. Atualize a página.";
  if (status === 429) return "Muitas tentativas. Aguarde antes de tentar novamente.";
  if (code === "ROLE_IN_USE") return "Não é possível excluir. Usuários vinculados: " + (count ?? "contagem indisponível") + ".";
  if (code === "LAST_ADMIN_PROTECTED") return "Mantenha ao menos um administrador com acesso.";
  if (code === "RBAC_VERSION_CONFLICT") return "A role foi alterada por outra pessoa. Nada foi salvo. Copie suas alterações e recarregue a página.";
  if (status === 409) return "Conflito ao salvar. Verifique o slug e atualize a página.";
  if (status === 400) return "Confira os dados informados.";
  return "Não foi possível confirmar a alteração. Confira o registro antes de tentar novamente.";
}
