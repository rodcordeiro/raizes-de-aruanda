import { notFound } from "next/navigation";

/** Recusa identificadores fora do formato antes de chamar a API. */
export function memberId(value: string) {
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) notFound();
  return Number(value);
}
