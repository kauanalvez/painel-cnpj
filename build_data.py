#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Gera data/mun/<TOM>.json.gz (um arquivo por município) a partir dos dados abertos de CNPJ da Receita Federal.

Pasta de entrada: os ZIPs da Receita do mês, sem extrair
  Estabelecimentos0..9.zip, Empresas0..9.zip, Socios0..9.zip, Cnaes.zip, Qualificacoes.zip

Uso (exemplo PE):
  python scripts/build_data.py --entrada C:/receita/2026-11 --uf PE
  python scripts/build_data.py --entrada C:/receita/2026-11 --uf PE --municipios 2611   # só Trindade (teste)

Só entram estabelecimentos ATIVOS (situação cadastral 02) da(s) UF(s) pedida(s).
Do sócio ficam apenas nome, tipo, qualificação e data de entrada (nunca CPF/CNPJ).
Por padrão remove o CPF que a Receita deixa no fim da razão social de MEI/empresário individual
(use --manter-cpf para não remover).
Apenas biblioteca padrão do Python 3.8+.
"""
import argparse
import csv
import gzip
import io
import json
import os
import re
import sys
import zipfile
from collections import defaultdict

csv.field_size_limit(1 << 24)

SUFIXO = {'estab': 'ESTABELE', 'emp': 'EMPRECSV', 'soc': 'SOCIOCSV',
          'cnae': 'CNAECSV', 'qual': 'QUALSCSV'}
TIPO_SOCIO = {'1': 'PESSOA JURÍDICA', '2': 'PESSOA FÍSICA', '3': 'ESTRANGEIRO'}


def linhas(pasta, tipo):
    """Lê, em fluxo, todos os ZIPs (ou arquivos já extraídos) do tipo pedido. CSV latin-1 com ';'."""
    suf = SUFIXO[tipo]
    achou = False
    for nome in sorted(os.listdir(pasta)):
        caminho = os.path.join(pasta, nome)
        if not os.path.isfile(caminho):
            continue
        if nome.lower().endswith('.zip'):
            with zipfile.ZipFile(caminho) as z:
                for m in z.namelist():
                    if m.upper().endswith(suf):
                        achou = True
                        with z.open(m) as f:
                            yield from csv.reader(
                                io.TextIOWrapper(f, encoding='latin-1', newline=''), delimiter=';')
        elif nome.upper().endswith(suf):
            achou = True
            with open(caminho, encoding='latin-1', newline='') as f:
                yield from csv.reader(f, delimiter=';')
    if not achou:
        sys.exit(f'ERRO: não encontrei arquivos do tipo {suf} em {pasta}')


def data_br(s):
    s = (s or '').strip()
    if len(s) == 8 and s.isdigit() and s != '00000000':
        return f'{s[6:8]}/{s[4:6]}/{s[0:4]}'
    return ''


def telefone(ddd, tel):
    ddd, tel = (ddd or '').strip(), (tel or '').strip()
    if not tel:
        return ''
    return f'({ddd}) {tel}' if ddd else tel


def endereco(r):
    esp = lambda x: re.sub(r'\s+', ' ', x or '').strip()
    logr = esp(f'{r[13]} {r[14]}')
    num, comp, bairro, cep = esp(r[15]), esp(r[16]), esp(r[17]), (r[18] or '').strip()
    nc = (f'{num} - {comp}' if num else comp) if comp else num
    txt = ', '.join(p for p in (logr, nc, bairro) if p)
    return f'{txt}, CEP: {cep}' if cep else txt


def capital(s):
    try:
        return float((s or '0').replace(',', '.'))
    except ValueError:
        return 0.0


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--entrada', required=True, help='pasta com os ZIPs da Receita')
    ap.add_argument('--saida', default='data', help='pasta data do site (padrão: data)')
    ap.add_argument('--uf', required=True, help='UF ou lista separada por vírgula, ex.: PE ou PE,PB')
    ap.add_argument('--municipios', default='', help='opcional: códigos TOM separados por vírgula')
    ap.add_argument('--manter-cpf', action='store_true', help='não remove CPF do fim da razão social')
    a = ap.parse_args()

    ufs = {u.strip().upper() for u in a.uf.split(',') if u.strip()}
    filtro = {m.strip().lstrip('0') for m in a.municipios.split(',') if m.strip()}

    print('1/4 Lendo tabelas de CNAE e qualificações…')
    cnae = {r[0].strip(): r[1].strip() for r in linhas(a.entrada, 'cnae') if len(r) >= 2}
    qual = {r[0].strip().zfill(2): r[1].strip() for r in linhas(a.entrada, 'qual') if len(r) >= 2}

    print(f'2/4 Lendo estabelecimentos ativos de {",".join(sorted(ufs))}…')
    est = defaultdict(list)
    raizes = set()
    total = descartadas = 0
    for r in linhas(a.entrada, 'estab'):
        total += 1
        if len(r) < 28:
            descartadas += 1
            continue
        if r[19] not in ufs or r[5] != '02':
            continue
        mun = r[20].strip().lstrip('0') or '0'
        if filtro and mun not in filtro:
            continue
        cnpj = r[0] + r[1] + r[2]
        est[mun].append([cnpj, None, r[4].strip(), 'M' if r[3] == '1' else 'F', r[11].strip(),
                         cnae.get(r[11].strip(), ''), endereco(r), r[17].strip(),
                         telefone(r[21], r[22]), r[27].strip().lower(), data_br(r[10]),
                         None, None, None, None])
        raizes.add(r[0])
        if total % 5_000_000 == 0:
            print(f'   {total:,} linhas lidas…'.replace(',', '.'))
    if descartadas:
        print(f'   AVISO: {descartadas} linhas com menos colunas que o esperado foram ignoradas.'
              ' Se forem muitas, o layout da Receita pode ter mudado.')
    n_est = sum(len(v) for v in est.values())
    print(f'   {n_est:,} estabelecimentos ativos em {len(est)} municípios.'.replace(',', '.'))
    if not n_est:
        sys.exit('Nenhum estabelecimento encontrado. Confira --uf, --municipios e a pasta de entrada.')

    print('3/4 Lendo empresas e sócios…')
    emp = {}
    for r in linhas(a.entrada, 'emp'):
        if r[0] in raizes and len(r) >= 6:
            razao = r[1].strip()
            if not a.manter_cpf:
                razao = re.sub(r'\s+\d{11}$', '', razao)
            emp[r[0]] = (razao, r[2].strip(), capital(r[4]), r[5].strip())
    soc = defaultdict(list)
    for r in linhas(a.entrada, 'soc'):
        if r[0] in raizes and len(r) >= 6:
            soc[r[0]].append([r[2].strip(), TIPO_SOCIO.get(r[1].strip(), ''),
                              qual.get(r[4].strip().zfill(2), ''), data_br(r[5])])

    print('4/4 Gravando arquivos…')
    pasta_mun = os.path.join(a.saida, 'mun')
    os.makedirs(pasta_mun, exist_ok=True)
    gerados, grandes = [], []
    for mun, lista in sorted(est.items(), key=lambda kv: int(kv[0]) if kv[0].isdigit() else 0):
        lista.sort(key=lambda x: x[0])
        s_mun = {}
        for row in lista:
            raiz = row[0][:8]
            e = emp.get(raiz, ('', '', 0.0, ''))
            row[1], row[13], row[11], row[12] = e[0], e[1], e[2], e[3]
            if raiz in soc and raiz not in s_mun:
                s_mun[raiz] = sorted(soc[raiz], key=lambda x: x[0])
            row[14] = len(s_mun.get(raiz, []))
        uf = next(iter(ufs)) if len(ufs) == 1 else ''
        dados = {'uf': uf, 'rows': lista, 'soc': s_mun}
        caminho = os.path.join(pasta_mun, f'{mun}.json.gz')
        with open(caminho, 'wb') as fb:
            with gzip.GzipFile(filename='', mode='wb', fileobj=fb, compresslevel=9, mtime=0) as gz:
                gz.write(json.dumps(dados, ensure_ascii=False, separators=(',', ':')).encode('utf-8'))
        kb = os.path.getsize(caminho) // 1024
        gerados.append(mun)
        if len(lista) > 100_000 or kb > 20_000:
            grandes.append((mun, len(lista), kb))

    arq_disp = os.path.join(a.saida, 'disponiveis.json')
    atuais = []
    if os.path.exists(arq_disp):
        with open(arq_disp, encoding='utf-8') as f:
            atuais = json.load(f)
    todos = sorted({str(c) for c in atuais} | set(gerados), key=lambda c: int(c) if c.isdigit() else 0)
    with open(arq_disp, 'w', encoding='utf-8') as f:
        json.dump(todos, f)

    print(f'\nConcluído: {len(gerados)} municípios gravados em {pasta_mun}')
    print(f'disponiveis.json agora tem {len(todos)} municípios.')
    if grandes:
        print('\nATENÇÃO, municípios grandes (podem ficar pesados no celular e no GitHub):')
        for m, n, kb in grandes:
            print(f'  TOM {m}: {n:,} estabelecimentos, {kb:,} KB compactado'.replace(',', '.'))


if __name__ == '__main__':
    main()
