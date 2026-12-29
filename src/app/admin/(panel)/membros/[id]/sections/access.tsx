import type { Member } from "@/lib/members";
import { Facts, Section } from "./section";

export function AccessSection({ member }: { member: Member }) {
  return (
    <Section id="acesso" title="Acesso ao sistema">
      <Facts items={[["Login", member.access.loginEnabled ? "Disponível" : "Sem login disponível"]]} />
      <p className="admin-hint">
        O nome de usuário é opcional e só existe para quem tem conta. A ficha continua válida sem ele.
      </p>
    </Section>
  );
}
