# Painel de Consulta CNPJ

Site estático (HTML/CSS/JS puro). O usuário escolhe **UF → município** e o painel carrega só o arquivo
`data/mun/<código TOM>.json` daquele município, sob demanda.

```
index.html
css/style.css
js/app.js
data/municipios.json     # 5.571 municípios por UF (Tabela TOM, UTF-8)
data/disponiveis.json    # códigos TOM com base publicada (marcados com ● na lista)
data/mun/<TOM>.json.gz   # {uf, rows, soc} de cada município (também aceita .json)
scripts/tom_para_json.py # regenera municipios.json a partir do CSV da TOM
scripts/build_data.py    # gera data/mun/*.json.gz e disponiveis.json a partir dos ZIPs da Receita
```

## Testar localmente
`python -m http.server 8000` e abrir http://localhost:8000 (não funciona abrindo o arquivo direto, por causa do `fetch`).

## Publicar no GitHub Pages
1. Criar repositório no GitHub e enviar estes arquivos (branch `main`).
2. Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)`.
3. O site fica em `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.

## Gerar os dados de uma UF (uma vez por mês)
1. Baixe, do mês desejado nos dados abertos de CNPJ da Receita, os ZIPs `Estabelecimentos0..9`, `Empresas0..9`, `Socios0..9`, `Cnaes` e `Qualificacoes` para uma pasta (sem extrair).
2. Na pasta do projeto: `python scripts/build_data.py --entrada CAMINHO_DA_PASTA --uf PE`
3. Envie `data/mun/` e `data/disponiveis.json` para o GitHub.

Opções: `--municipios 2611` (só alguns municípios), `--manter-cpf` (não remover CPF do fim da razão social).
