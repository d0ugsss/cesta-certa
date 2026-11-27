# Cesta Certa

App da família para montar a lista de compras e ver em qual supermercado de Mateus Leme (MG) ela sai mais barata hoje: Supermercados BH, Rena, Parreira e ABC Varejão.

Funciona no celular e no computador e pode ser instalado na tela inicial (PWA). A lista fica salva no aparelho e funciona sem internet.

> **Estado atual:** os preços são **de exemplo**. Os preços reais entram quando os conectores dos mercados estiverem prontos.

## Regras de precisão

- Só entra na comparação preço lido **hoje**, no sistema do próprio mercado.
- Item que não foi encontrado num mercado aparece como “não encontrado hoje”. Nunca recebe preço estimado.
- A comparação “um mercado” soma só os itens que todos os mercados têm hoje. O resto aparece à parte.
- Mercado que não atualizou hoje fica fora da comparação.
- Rena e ABC ficam em frente um do outro e contam como uma parada só.
- Dividir a compra só é sugerido se cada parada extra economizar mais que o limite (padrão R$ 15).

A lógica está em `src/core/compare.ts`, com testes em `src/core/compare.test.ts`.

## Rodar no computador

```bash
npm install
npm run dev
```

## Testes e build

```bash
npm test
npm run build
```

## Publicar de graça

**Vercel (recomendado):** importe o repositório em vercel.com/new. Não precisa de configuração: o Vercel detecta o Vite sozinho. O `vercel.json` coloca as funções na região de São Paulo (`gru1`), porque os sites dos mercados bloqueiam acesso de fora do Brasil.

Depois do deploy, abra `/api/diagnostico` no endereço do projeto. Ele mostra, a partir de São Paulo, se as páginas públicas de cada mercado respondem.

**GitHub Pages:** em Settings → Pages do repositório, escolha “GitHub Actions” como fonte. O workflow `.github/workflows/pages.yml` roda os testes, faz o build e publica a cada push na `main`.
