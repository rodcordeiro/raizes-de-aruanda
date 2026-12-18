import type { WikiGuide } from "./index";

/** Reduz texto e consulta ao mesmo vocabulário sem acentos. */
function words(value: string): string[] {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").match(/[\p{L}\p{N}]+/gu) ?? [];
}

/** Admite uma inserção, remoção, troca ou inversão de letras vizinhas. */
function matches(term: string, word: string): boolean {
  if (term === word || (term.length >= 3 && word.startsWith(term))) return true;
  if (term.length < 4 || Math.abs(term.length - word.length) > 1) return false;
  let i = 0;
  while (i < term.length && term[i] === word[i]) i++;
  if (term.length > word.length) return term.slice(i + 1) === word.slice(i);
  if (word.length > term.length) return word.slice(i + 1) === term.slice(i);
  return term.slice(i + 1) === word.slice(i + 1) ||
    (term[i] === word[i + 1] && term[i + 1] === word[i] && term.slice(i + 2) === word.slice(i + 2));
}

/** Pesquisa exclusivamente nos guias visíveis, preservando a ordem de leitura. */
export function searchGuides(visible: WikiGuide[], query: string) {
  const terms = words(query);
  if (!terms.length) return [];
  return visible.filter(guide => {
    const tokens = words([guide.title, guide.description, ...guide.keywords, guide.text].join(" "));
    return terms.every(term => tokens.some(word => matches(term, word)));
  });
}
