# Open Finance no FinZoni

A integração está desativada por padrão. Nenhum banco ou provedor foi contratado ou conectado. Sem configuração, a rota devolve HTTP 503 antes de consultar serviços externos. A importação CSV continua disponível.

## Ativação

É preciso escolher um participante ou agregador habilitado e implementar um gateway compatível com o contrato abaixo. A URL de uma API bancária genérica não basta. No servidor Vercel, defina as variáveis de ambiente:

- `SUPABASE_URL` e `SUPABASE_ANON_KEY` do mesmo projeto usado pelo app para validar a sessão em `/auth/v1/user`.
- `OPEN_FINANCE_GATEWAY_URL` com o endpoint HTTPS completo do gateway.
- `OPEN_FINANCE_GATEWAY_KEY` com a chave privada de acesso ao gateway.
- `OPEN_FINANCE_CONSENT_ORIGIN` com a origem HTTPS exata da página de autorização hospedada, sem caminho.

Não publique chaves privadas no HTML, JavaScript cliente ou repositório. Antes de ativar, valide em homologação os fluxos de autorização, expiração, isolamento entre usuários, revogação e indisponibilidade. Defina controles de acesso, limites de requisições, finalidade, retenção e exclusão conforme a LGPD. Evite registros de cabeçalhos, links de consentimento e dados bancários.

## Contrato do gateway

O navegador chama `POST /api/open-finance` com JSON e sessão Supabase Bearer. A rota verifica a sessão e envia ao gateway um POST JSON autenticado com a chave privada. Acrescenta `userId` obtido exclusivamente da sessão validada. O gateway deve verificar a chave, restringir toda operação ao titular e validar o consentimento a cada leitura. Respostas de sucesso devem ser JSON com HTTP 200. Em caso de erro, use status não 2xx.

| action | Campos adicionais enviados | Resposta |
| --- | --- | --- |
| list | nenhum | `{"connections":[{"id":"c1","name":"Banco","status":"active"}]}` |
| consent | `"scope":"transactions:read"` | `{"url":"https://consent.example/iniciar"}` |
| transactions | `"connectionId":"c1","month":"2026-02"` | `{"complete":true,"transactions":[{"id":"t1","date":"2026-02-03","description":"Teste","account":"Conta A","cents":-1234,"currency":"BRL"}]}` |
| revoke | `"connectionId":"c1"` | `{"revoked":true}` |

Estados aceitos são `active`, `pending`, `expired` e `revoked`. O gateway deve emitir um link de curta duração e uso único, vincular o fluxo ao titular, validar state e callback, custodiar e renovar tokens com segurança, efetivar a revogação e redirecionar para uma URL fixa do app sem segredos. O FinZoni não recebe senhas bancárias. Ao voltar, abra Bancos no extrato e atualize as conexões.

Entregue apenas transações efetivadas em BRL do mês solicitado, com data local ISO e centavos inteiros assinados, negativos para saídas. Agregue as páginas no gateway. A rota rejeita meses incompletos ou com mais de 2.000 lançamentos. Os IDs opacos aceitam até 160 caracteres ASCII alfanuméricos ou `_ . : -`. O ID da transação deve ser único por usuário entre contas e instituições e permanecer estável após reconexões.

## Importação e testes

A confirmação salva as linhas em `extratoDespezzas.rows` com origem Open Finance e classificação “A conferir”, sem alterar saldos ou orçamento. A deduplicação usa o ID bancário. Confira possíveis sobreposições com CSV manualmente. A revogação mantém o histórico importado. Não há sincronização automática.

Execute `node tests/open-finance.test.cjs` em Node 22.18+ ou 24. Os testes usam respostas simuladas, sem chamadas financeiras reais.
