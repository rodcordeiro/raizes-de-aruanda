---
id: roles-usuarios
title: "Como atribuir ou revogar roles de um usuário?"
description: "Confira as permissões efetivas e altere um vínculo por vez."
module: roles
order: 27
permissions: ["role:assign"]
keywords: ["acesso","usuário","atribuição"]
related: ["roles-gerenciar"]
updatedAt: 2026-12-28
---

Você precisa de autorização para administrar os acessos.

1. Abra **Roles** e vá até **Roles por usuário**.
2. Informe parte do nome ou usuário e selecione **Buscar usuário**.
3. Confira o identificador entre parênteses e selecione a pessoa correta.
4. Revise as roles atuais e as permissões efetivas antes de selecionar **Atribuir** ou **Revogar** ao lado da função desejada.
5. Confira a mensagem e a lista de acessos antes de repetir a operação para outra função.

**Resultado esperado**

Cada vínculo é salvo separadamente. Uma permissão concedida por outra role continua disponível após a revogação.

**Problemas comuns**

Só aparecem pessoas com usuário de login. Se alguém não aparecer, confira a ficha em **Filhos**, caso tenha acesso. Se a lista atingir 20 resultados, refine a pesquisa. O sistema impede remover o acesso do último administrador. Se a conexão falhar, consulte o usuário novamente antes de repetir a alteração.
