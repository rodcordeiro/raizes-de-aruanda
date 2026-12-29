"use client";

import { logout } from "@/app/admin/actions";
import { forgetSelection } from "@/lib/member-selection";
import { exclusive } from "@/lib/session-recovery";

/** Espera uma renovação em curso, para que ela não regrave os cookies depois da saída. */
export function LogoutForm() {
  return (
    <form action={() => { forgetSelection(); return exclusive(logout); }}>
      <button className="admin-header__logout" type="submit">
        Sair
      </button>
    </form>
  );
}
