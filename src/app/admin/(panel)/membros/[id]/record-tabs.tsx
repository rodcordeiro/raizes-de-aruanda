"use client";

import { useState } from "react";
import { Tabs } from "@/components/admin/tabs";
import { MEMBER_TABS, type MemberTab } from "@/lib/members";

/** Abas da ficha. A escolhida fica no endereço, para recarregar no mesmo lugar. */
export function RecordTabs({ initial, cadastro, religiao }: { initial: MemberTab } & Record<MemberTab, React.ReactNode>) {
  const [active, setActive] = useState(initial);
  const panels = { cadastro, religiao };
  return (
    <Tabs label="Partes da ficha" active={active}
      items={(Object.keys(MEMBER_TABS) as MemberTab[]).map(id => ({ id, label: MEMBER_TABS[id], panel: panels[id] }))}
      onChange={id => {
        setActive(id);
        window.history.replaceState(null, "", id === "cadastro" ? window.location.pathname : `?aba=${id}`);
      }} />
  );
}
