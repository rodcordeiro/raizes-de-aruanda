"use client";

import { logout } from "@/app/admin/actions";
import { exclusive } from "@/lib/session-recovery";

/** Espera uma renovação em curso, para que ela não regrave os cookies depois da saída. */
export function LogoutForm() {
  return (
    <form action={() => exclusive(logout)}>
      <button className="admin-header__logout" type="submit">
        Sair
      </button>
    </form>
  );
}
