# Segurança e privacidade do FinZoni Web

Este roteiro cobre o código do repositório. Não confirma políticas ativas no banco nem certifica conformidade com a LGPD. Use homologação isolada com contas e lançamentos fictícios.

## Publicação do Zoni

1. Configure no ambiente de execução das Functions da Vercel o segredo `NVIDIA_API_KEY`, a origem HTTPS `SUPABASE_URL` do mesmo projeto usado pela interface e `SUPABASE_PUBLISHABLE_KEY` ou `SUPABASE_ANON_KEY`. O Zoni prioriza a primeira chave pública. Para habilitar também a integração bancária, confira as variáveis específicas dessa integração. Não use service_role nem exponha a chave NVIDIA em arquivos estáticos, builds públicos ou logs.
2. Publique o site e as funções juntos com a raiz do projeto na Vercel. Use Node 22 ou superior, com suporte a fetch e duração de 60 segundos. Inclua o módulo local `supabase/functions/_shared/nvidia-gateway.js` no pacote. Não há dependência npm adicional. Teste o deploy de prévia antes de alterar a produção.
3. O navegador usa POST JSON para `/api/nvidia-proxy` na mesma origem. O alias `/api/nvidia` tem as mesmas verificações. O servidor valida o Bearer da sessão em `/auth/v1/user` e bloqueia usuários anônimos. Sem configuração, a IA fica indisponível. A sessão não é encaminhada à NVIDIA. As ações chat e models recusam o campo apiKey.
4. Se houver Edge Function antiga no Supabase, atualize-a junto com os módulos compartilhados ou desative-a. Para acesso direto por navegador, defina `FINZONI_WEB_ORIGIN` como a origem HTTPS exata, sem barra final. A aplicação web não precisa dessa rota adicional.
5. Antes da abertura comercial, configure limites distribuídos por identidade e IP, teto de gastos, alertas e modelos contratados permitidos. O limite local de 20 solicitações por usuário por minuto é reiniciado a cada nova instância e não é uma cota global. O gateway limita JSON serializado a 256 KiB e a saída a 4096 tokens. Limite também o tamanho antes do processamento no provedor de hospedagem. A autenticação não comprova assinatura paga. Caso haja restrição de plano, valide a assinatura no servidor.

## Transição e isolamento

- Revogue e substitua chaves NVIDIA anteriormente usadas pelos clientes. Inventarie o campo legado nvidiaApiKey em finances.data, exportações e cópias de segurança sem registrar valores. Confirme o formato da coluna e o conteúdo serializado antes de programar uma limpeza auditável. Não conte com a próxima gravação de cada usuário para apagar segredos históricos.
- A pasta mobile é um cliente separado. Versões antigas enviam a chave no corpo, podem regravar dados legados e perdem acesso à IA. Atualize ou retire essas versões antes de compartilhar o ambiente de produção.
- Em homologação, confira `supabase_rls.sql`, as permissões efetivas e todas as políticas de public.finances. O script só substitui quatro políticas por nome. Outras políticas permissivas podem ampliar o acesso. Confirme RLS ativa, user_id obrigatório e único vinculado ao titular, nenhum acesso de anon, e apenas SELECT, INSERT, UPDATE e DELETE para authenticated. Revise também views e funções privilegiadas. Não publique credenciais privilegiadas no cliente.
- Crie duas contas fictícias A e B e uma sessão sem login. Verifique pelo cliente real que A consegue criar, ler, atualizar e apagar seu próprio registro. A não deve ler, alterar ou apagar o registro de B nem inserir em nome de B ou trocar a titularidade. Repita com B e confira os registros finais. A sessão sem login não deve acessar nenhuma linha. Teste também troca de usuário em duas abas, gravação pendente, conta nova, expiração da sessão e limpeza do histórico do chat.
- Execute `node --test tests/nvidia-auth.test.cjs tests/zoni.test.cjs` localmente. Em prévia, valide ambas as rotas com sessão ausente (401), sessão válida (models e chat), falha do provedor sem detalhes internos e ausência de chaves nos dados salvos e exportados. Esses testes locais simulam integrações externas e não validam o banco remoto.

## LGPD e operação

- Mapeie finalidade, base legal, retenção e destinatários de cada fluxo. Informe antes do uso quais mensagens, resumos financeiros e resultados de ferramentas seguem para a NVIDIA. Minimize identificadores, permita usar os recursos locais sem IA e revise o envio automático de informações. Registre consentimentos quando aplicáveis.
- Verifique contratos com operadores, locais de processamento e mecanismos de transferência internacional. Publique aviso de privacidade e canal do titular. Valide identificação e atendimento de acesso, correção, portabilidade, revogação e exclusão, incluindo prazos, exceções legais, cópias de segurança e operadores.
- Restrinja acesso administrativo com MFA e privilégio mínimo. Registre apenas eventos necessários, sem tokens, corpos de requisição, conversas ou lançamentos. Defina retenção e teste restauração e resposta a incidentes, incluindo avaliação de comunicação à ANPD e aos titulares.
- Revise a renderização de texto importado, transações e respostas da IA contra injeção de HTML. Use texto puro ou sanitização adequada. Teste uma política de segurança de conteúdo e revise scripts de terceiros antes da liberação.
