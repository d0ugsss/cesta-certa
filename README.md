# Cesta Certa

App da família para montar a lista de compras e ver em qual supermercado de Mateus Leme (MG) ela sai mais barata hoje: Supermercados BH, Rena, Parreira e ABC Varejão.

Funciona no celular e no computador e pode ser instalado na tela inicial (PWA). A lista fica salva no aparelho e funciona sem internet.

## Buscar preços em Mateus Leme

Na aba **Buscar**, digite duas letras ou mais. Depois de uma breve pausa na digitação, o servidor consulta os preços disponíveis nas fontes da cidade. **Atualizar agora** repete a leitura. A busca aceita acentos e mostra as opções em ordem de preço da embalagem. Cada resultado traz a loja, a hora da consulta e o link da fonte. A disponibilidade na prateleira depende da loja.

| Mercado | Cobertura |
| --- | --- |
| Supermercados BH | Consulta automática às ofertas vigentes para Mateus Leme. A rede publica uma seleção de produtos por período. |
| Rena | Encarte regional disponível na aba Mercados. A edição verificada é um PDF em imagem. A leitura de preços por produto depende de uma fonte verificável. |
| Parreira | Consulta ao vivo das páginas de produtos compartilhadas pela unidade Centro. A fonte informa o preço publicado, a validade e, quando visível, o valor anterior “De”. O catálogo completo da unidade ainda depende de acesso a uma fonte do mercado. |
| ABC Varejão | Sem catálogo local verificável. |

As consultas acontecem durante a busca ou pelo botão, sem agendamento. Falhas, itens retirados e preços vencidos ficam fora do resultado. As listas da família continuam usando o banco quando ele está configurado.

## Regras de precisão

- Só entra na comparação preço lido **hoje**, no sistema do próprio mercado.
- Item que não foi encontrado num mercado aparece como “não encontrado hoje”. Nunca recebe preço estimado.
- A comparação “um mercado” soma só os itens que todos os mercados têm hoje. O resto aparece à parte.
- Mercado que não atualizou hoje fica fora da comparação.
- Rena e ABC ficam em frente um do outro e contam como uma parada só.
- Dividir a compra só é sugerido se cada parada extra economizar mais que o limite (padrão R$ 15).

A lógica está em `src/core/compare.ts`, com testes em `src/core/compare.test.ts`.

## Rodar no computador (Node 22 ou superior)

```bash
npm install
npm run dev
```

Abra o endereço indicado pelo Vite e selecione Buscar. O modo local consulta o BH e o Parreira Centro pela internet e salva as listas no aparelho. Para testar também o banco e o login da família, use o ambiente Vercel do projeto.

## Testes e build

```bash
npm test
npm run build
```

## Publicar de graça

**Vercel (recomendado):** importe o repositório em vercel.com/new. Não precisa de configuração: o Vercel detecta o Vite sozinho. O `vercel.json` coloca as funções na região de São Paulo (`gru1`), porque os sites dos mercados bloqueiam acesso de fora do Brasil.

Depois do deploy, abra `/api/diagnostico` no endereço do projeto. Ele mostra, a partir de São Paulo, se as páginas públicas de cada mercado respondem.

**GitHub Pages** serve a interface estática e pode ser publicado manualmente pelo GitHub Actions quando Pages estiver habilitado. Pushes na main rodam os testes e o build no GitHub, e a Vercel publica o app. A consulta usa a função de servidor do Vercel ou o servidor de desenvolvimento local.
