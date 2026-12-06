#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Gera data/ref/regioes.json: resumo de estabelecimentos ativos por município e por divisão de CNAE (2 dígitos).
Lê os arquivos que já existem em data/mun (não altera nenhum) e a UF de cada município em data/municipios.json.
Rode de novo depois de cada carga de UF nova (ou de uma atualização mensal):

  python scripts/build_regioes.py
  python scripts/build_regioes.py --dados data --saida data/ref/regioes.json

Apenas biblioteca padrão do Python 3.8+.
"""
import argparse, gzip, json, os, sys
from datetime import date

# Divisões da CNAE 2.0 (IBGE). Confira os nomes na tabela oficial se for usar em material formal.
DIVISOES = {
 '01':'Agricultura, pecuária e serviços relacionados','02':'Produção florestal','03':'Pesca e aquicultura',
 '05':'Extração de carvão mineral','06':'Extração de petróleo e gás natural','07':'Extração de minerais metálicos',
 '08':'Extração de minerais não-metálicos','09':'Apoio à extração de minerais','10':'Fabricação de produtos alimentícios',
 '11':'Fabricação de bebidas','12':'Fabricação de produtos do fumo','13':'Fabricação de produtos têxteis',
 '14':'Confecção de artigos do vestuário e acessórios','15':'Couros, artigos para viagem e calçados',
 '16':'Fabricação de produtos de madeira','17':'Celulose, papel e produtos de papel','18':'Impressão e reprodução de gravações',
 '19':'Derivados do petróleo e biocombustíveis','20':'Fabricação de produtos químicos','21':'Produtos farmoquímicos e farmacêuticos',
 '22':'Produtos de borracha e de material plástico','23':'Produtos de minerais não-metálicos','24':'Metalurgia',
 '25':'Produtos de metal, exceto máquinas e equipamentos','26':'Equipamentos de informática, eletrônicos e ópticos',
 '27':'Máquinas, aparelhos e materiais elétricos','28':'Fabricação de máquinas e equipamentos',
 '29':'Veículos automotores, reboques e carrocerias','30':'Outros equipamentos de transporte','31':'Fabricação de móveis',
 '32':'Fabricação de produtos diversos','33':'Manutenção, reparação e instalação de máquinas','35':'Eletricidade, gás e outras utilidades',
 '36':'Captação, tratamento e distribuição de água','37':'Esgoto e atividades relacionadas','38':'Coleta e tratamento de resíduos',
 '39':'Descontaminação e gestão de resíduos','41':'Construção de edifícios','42':'Obras de infraestrutura',
 '43':'Serviços especializados para construção','45':'Comércio e reparação de veículos e motocicletas',
 '46':'Comércio por atacado','47':'Comércio varejista','49':'Transporte terrestre','50':'Transporte aquaviário',
 '51':'Transporte aéreo','52':'Armazenamento e auxiliares dos transportes','53':'Correio e entregas','55':'Alojamento',
 '56':'Alimentação','58':'Edição e edição integrada à impressão','59':'Cinema, vídeo, televisão, som e música',
 '60':'Rádio e televisão','61':'Telecomunicações','62':'Tecnologia da informação','63':'Serviços de informação',
 '64':'Serviços financeiros','65':'Seguros, previdência complementar e planos de saúde','66':'Auxiliares dos serviços financeiros e seguros',
 '68':'Atividades imobiliárias','69':'Jurídicas, contabilidade e auditoria','70':'Sedes de empresas e consultoria em gestão',
 '71':'Arquitetura, engenharia e análises técnicas','72':'Pesquisa e desenvolvimento científico','73':'Publicidade e pesquisa de mercado',
 '74':'Outras atividades profissionais, científicas e técnicas','75':'Atividades veterinárias','77':'Aluguéis não-imobiliários',
 '78':'Seleção e locação de mão de obra','79':'Agências de viagens e turismo','80':'Vigilância, segurança e investigação',
 '81':'Serviços para edifícios e paisagismo','82':'Serviços de escritório e apoio administrativo','84':'Administração pública e seguridade social',
 '85':'Educação','86':'Atenção à saúde humana','87':'Saúde integrada com assistência social (residências)',
 '88':'Assistência social sem alojamento','90':'Atividades artísticas, criativas e de espetáculos','91':'Patrimônio cultural e ambiental',
 '92':'Jogos de azar e apostas','93':'Esportes, recreação e lazer','94':'Organizações associativas',
 '95':'Reparação de equipamentos de informática e objetos pessoais','96':'Outros serviços pessoais','97':'Serviços domésticos',
 '99':'Organismos internacionais',
}

def ler(caminho):
    op = gzip.open if caminho.endswith('.gz') else open
    with op(caminho, 'rt', encoding='utf-8') as f:
        return json.load(f)

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--dados', default='data', help='pasta data do site (padrão: data)')
    ap.add_argument('--saida', default=os.path.join('data', 'ref', 'regioes.json'))
    a = ap.parse_args()

    pasta = os.path.join(a.dados, 'mun')
    if not os.path.isdir(pasta):
        sys.exit(f'ERRO: pasta {pasta} não encontrada. Rode na raiz do repositório.')

    uf_de, nome_de = {}, {}
    arq_m = os.path.join(a.dados, 'municipios.json')
    if os.path.exists(arq_m):
        for uf, lst in ler(arq_m).items():
            for tom, nome in lst:
                uf_de[tom], nome_de[tom] = uf, nome
    else:
        print('AVISO: data/municipios.json não encontrado; a UF virá do campo "uf" de cada arquivo.')

    mun, ufs, sem_uf, estranhos, n_arq = {}, {}, [], 0, 0
    for nome in sorted(os.listdir(pasta)):
        if nome.endswith('.json.gz'): tom = nome[:-8]
        elif nome.endswith('.json'): tom = nome[:-5]
        else: continue
        d = ler(os.path.join(pasta, nome)); n_arq += 1
        tom = tom.lstrip('0') or '0'
        uf = uf_de.get(tom) or (d.get('uf') if isinstance(d, dict) else '') or ''
        if not uf: sem_uf.append(tom); uf = '??'
        cont = {}
        for r in (d['rows'] if isinstance(d, dict) else d):
            cn = (r[4] if len(r) > 4 else '') or ''
            if not (len(cn) == 7 and cn.isdigit()):
                estranhos += 1; continue
            cont[cn[:2]] = cont.get(cn[:2], 0) + 1
        total = sum(cont.values())
        if not total: continue
        mun[tom] = {'u': uf, 'n': nome_de.get(tom, tom), 't': total, 'd': cont}
        u = ufs.setdefault(uf, {'total': 0, 'mun': 0}); u['total'] += total; u['mun'] += 1

    if not mun:
        sys.exit('Nenhum município com dados. Confira a pasta data/mun.')
    if estranhos:
        print(f'AVISO: {estranhos} linhas sem CNAE de 7 dígitos na posição esperada foram ignoradas. '
              'Se forem muitas, o formato dos arquivos pode ser diferente do esperado.')
    if sem_uf:
        print(f'AVISO: {len(sem_uf)} municípios sem UF identificada (aparecem como "??"): {", ".join(sem_uf[:10])}')

    usadas = {c for m in mun.values() for c in m['d']}
    saida = {'gerado_em': date.today().strftime('%d/%m/%Y'), 'ufs': ufs,
             'div': {c: DIVISOES.get(c, 'Divisão ' + c) for c in sorted(usadas)}, 'mun': mun}
    os.makedirs(os.path.dirname(a.saida) or '.', exist_ok=True)
    with open(a.saida, 'w', encoding='utf-8') as f:
        json.dump(saida, f, ensure_ascii=False, separators=(',', ':'))
    print(f'Lidos {n_arq} arquivos. Gravado {a.saida} ({os.path.getsize(a.saida)//1024} KB).')
    for uf, u in sorted(ufs.items()):
        tot = f'{u["total"]:,}'.replace(',', '.')
        print(f'  {uf}: {u["mun"]} municípios, {tot} estabelecimentos ativos')

if __name__ == '__main__':
    main()
