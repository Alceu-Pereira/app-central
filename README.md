# App Central

Painel pessoal em português do Brasil para centralizar vários subapps em um só lugar, pronto para celular e computador (PWA instalável).

## Como rodar localmente

1. Instale as dependências (só precisa na primeira vez):

```bash
npm install
```

2. Inicie o servidor de desenvolvimento:

```bash
npm run dev
```

3. Abra no navegador o endereço mostrado no terminal (normalmente `http://localhost:5173`).

### Como testar o PWA instalado

O modo de produção ativa o Service Worker completo do PWA:

```bash
npm run build
npm run preview
```

Abra `http://localhost:4173` no Chrome ou Edge e clique no ícone de **Instalar** na barra de endereço.

## Estrutura de pastas

- `src/apps/registry.js` — lista central de subapps
- `src/apps/habitos/` — subapp **Hábitos** (independente)
- `src/apps/financas/` — subapp **Finanças** (independente)
- `src/components/Layout.jsx` — cabeçalho e barra de navegação do app
- `src/pages/Home.jsx` — tela inicial com os cards de cada subapp

## Como adicionar um novo subapp

1. Crie uma pasta nova em `src/apps/nome-do-subapp/` com um arquivo `index.jsx`.
2. Abra `src/apps/registry.js`, importe o componente e adicione um novo item no array `subapps`.
3. O card na tela inicial, o link no menu e a rota serão criados automaticamente.
