---
id: membros-acesso
title: "Como bloquear ou liberar o login de um filho?"
description: "Impeça ou libere a entrada no sistema sem mudar a situação da pessoa na Casa."
module: membros
order: 34
permissions: ["member:read","member:access"]
keywords: ["bloquear","desbloquear","desabilitar","reabilitar","login","sessão","acesso"]
related: ["membros-consultar","membros-alteracoes"]
updatedAt: 2026-12-29
---

Controle a entrada no sistema. O vínculo com a Casa, a ficha e o histórico não mudam, e nada é apagado.

Você precisa de permissão para consultar filhos e administrar o acesso.

1. Abra **Filhos**, encontre a pessoa e selecione **Abrir ficha**.
2. Na aba **Cadastro**, vá até **Acesso ao sistema**. Cada linha mostra um motivo que pode impedir o login.
3. Selecione a ação:
   - **Bloquear login** ou **Desbloquear login**, para impedir ou liberar só a entrada;
   - **Desabilitar cadastro** ou **Reabilitar cadastro**, para a parte administrativa do cadastro.
4. Leia o efeito e confirme. **Cancelar** não muda nada.

**Resultado esperado**

A ficha mostra a mensagem de confirmação e o novo estado. Ao bloquear ou desabilitar, todas as sessões da pessoa são encerradas. Ao liberar, ela precisa entrar de novo.

**Problemas comuns**

- **O login continua indisponível depois de desbloquear:** confira as outras linhas. O cadastro pode estar desabilitado, ou a situação na Casa pode impedir o login.
- **Sem credenciais:** a pessoa ainda não tem usuário e senha.
- **Esta mudança deixaria a Casa sem administrador com acesso:** nada foi feito. Libere outro administrador antes.
- **A ficha mudou desde que você abriu esta tela:** nada foi feito. Selecione **Atualizar ficha** e confira antes de repetir.
- **O encerramento das sessões ainda não foi confirmado:** a restrição já vale. O sistema conclui sozinho em alguns minutos, e não é preciso repetir.


Com permissão de convite, uma pessoa ativa ou em licença, sem credenciais e sem restrições, pode receber **Emitir convite**. Informe o usuário na primeira emissão; confirme e compartilhe o link manualmente. Ele vale 24 horas e só é utilizado uma vez. Emitir outro invalida o anterior. A pessoa define a primeira senha e depois entra normalmente. Em caso de resposta incerta, confira a ficha ou tente o login antes de solicitar outro convite.
