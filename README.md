# JE Beauty Professional

Loja virtual de produtos de beleza com catálogo, pedidos e painel de gestão.

## Funcionalidades

- Catálogo com busca, categorias, ordenação, fotos e disponibilidade.
- Sacola e envio de pedidos com dados de contato, retirada/entrega e pagamento de preferência.
- Painel `/gerente` para produtos, estoque, pedidos, vendas, despesas, caixa e relatórios.
- Banco persistente D1 e fotos armazenadas em R2 no ambiente de hospedagem.
- Autenticação própria para a gerência; senhas, token de inicialização e dados de clientes ficam fora do repositório.

## Hospedagem

A aplicação usa Next.js/Vinext e funções de servidor. GitHub mantém o código-fonte; GitHub Pages sozinho não executa as rotas de servidor necessárias para pedidos, login e estoque. A loja publicada roda no ambiente Sites/Workers conectado ao D1 e ao R2.

Para desenvolver localmente, use Node.js 22.13+ e pnpm conforme o `package.json`. Não coloque segredos nem exporte dados reais do banco para este repositório.
