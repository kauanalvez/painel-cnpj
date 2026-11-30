#!/usr/bin/env python3
"""Converte Tabela_de_Municipios_TOM.csv (Latin-1, separador ;) em data/municipios.json (UTF-8).
Uso: python scripts/tom_para_json.py Tabela_de_Municipios_TOM.csv data/municipios.json
Formato: {"UF": [["codigo_TOM", "Nome do município"], ...]}"""
import csv, io, json, sys, unicodedata
src, dst = sys.argv[1], sys.argv[2]
raw = open(src, 'rb').read()
try: txt = raw.decode('utf-8')
except UnicodeDecodeError: txt = raw.decode('latin-1')
rows = list(csv.reader(io.StringIO(txt), delimiter=';'))[1:]
out = {}
for tom, ibge, nome_tom, nome_ibge, uf in rows:
    nome = nome_ibge.strip() or nome_tom.strip().title()
    out.setdefault(uf.strip(), []).append([tom.strip().lstrip('0') or '0', nome])
key = lambda m: unicodedata.normalize('NFD', m[1]).encode('ascii', 'ignore').decode().lower()
for uf in out: out[uf].sort(key=key)
json.dump(out, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(sum(len(v) for v in out.values()), 'municípios em', len(out), 'UFs')
