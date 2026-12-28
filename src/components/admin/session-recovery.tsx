"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { recoverSession } from "@/lib/session-recovery";

/** Renova a sessão e volta ao painel. Só pede novo login quando a sessão não pode ser recuperada. */
export function SessionRecovery({ target }: { target: string }) {
  const [unavailable, setUnavailable] = useState(false);
  const started = useRef(false);

  const recover = useCallback(async () => {
    setUnavailable(false);
    const result = await recoverSession();
    if (result === "unavailable") setUnavailable(true);
    else window.location.replace(result === "active" ? target : "/admin/login?aviso=sessao");
  }, [target]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void recover();
  }, [recover]);

  return (
    <div className="login-form">
      <h1 className="login-title">Recuperar acesso</h1>
      {unavailable ? (
        <>
          <p className="login-error" role="alert">
            Não foi possível confirmar seu acesso agora. Você não foi desconectado deste aparelho. Aguarde um pouco e tente novamente.
          </p>
          <button className="login-submit" type="button" onClick={() => void recover()}>
            Tentar novamente
          </button>
          <a className="login-link" href="/admin/login">
            Entrar novamente
          </a>
        </>
      ) : (
        <p className="login-notice" role="status">
          Confirmando seu acesso. Aguarde…
        </p>
      )}
      <noscript>
        <p className="login-error">
          Esta página precisa de JavaScript. <a href="/admin/login">Entrar novamente</a>
        </p>
      </noscript>
    </div>
  );
}
