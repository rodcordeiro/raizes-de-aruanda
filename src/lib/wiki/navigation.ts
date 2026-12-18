import type { WikiGuide } from "./index";

/** Resolve os destinos a partir da lista visível já ordenada pelo servidor. */
export function navigation(visible: WikiGuide[], current: WikiGuide) {
  const siblings = visible.filter(item => item.module === current.module);
  const position = siblings.findIndex(item => item.id === current.id);
  const related = visible.filter(item => item.id !== current.id && current.related.includes(item.id));
  return { previous: siblings[position - 1], next: siblings[position + 1], related };
}
