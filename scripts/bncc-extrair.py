"""Gera public/core/bncc-dados.js a partir do PDF oficial da BNCC (MEC).

Não roda no deploy nem nos testes: só quando a BNCC precisar ser extraída de novo.

    pip install pypdf
    # PDF oficial (versão final, com Ensino Fundamental e Ensino Médio, 600 páginas):
    #   http://basenacionalcomum.mec.gov.br/images/BNCC_EI_EF_110518_versaofinal_site.pdf
    python3 -I scripts/bncc-extrair.py caminho/do/BNCC_EI_EF_110518_versaofinal_site.pdf
    node scripts/bncc-sql.js > supabase/migrations/20261211000001_bncc_completa.sql

Regras da extração (conferidas à mão em 11/12/2026):
- cada habilidade começa em "(CÓDIGO)" e termina na primeira linha que acaba em ponto final;
- cabeçalhos e rodapés das páginas (linhas só em maiúsculas, número de página) são ignorados;
- a maioria dos códigos aparece mais de uma vez no documento: o texto escolhido é o que mais se repete;
- só entram os anos finais do Fundamental (6º ao 9º) dos componentes do Proff e as cinco áreas do Ensino Médio;
- as sequências de cada componente são conferidas: nenhum número pode faltar.
"""
import json
import re
import sys
import unicodedata
from datetime import date

CODIGO = re.compile(r'\((E[FM]\d{2}[A-Z]{2,3}\d{2,3})\)')
INTERESSE = re.compile(r'^(EF(0[6-9]|67|69|89)(MA|LP|CI|HI|GE|LI|AR|EF)|EM13(MAT|LP|LGG|CNT|CHS))')
# habilidade que, no documento oficial, termina sem ponto final: quantas linhas ela ocupa
SEM_PONTO = {'EF67LP27': 3}
# cabeçalhos das competências específicas do Ensino Médio, na ordem do documento
AREAS_EM = [
    ('LGG', 'COMPETÊNCIAS ESPECÍFICAS DE LINGUAGENS E SUAS'),
    ('MAT', 'COMPETÊNCIAS ESPECÍFICAS DE MATEMÁTICA E SUAS'),
    ('CNT', 'COMPETÊNCIAS ESPECÍFICAS DE CIÊNCIAS DA NATUREZA E'),
    ('CHS', 'COMPETÊNCIAS ESPECÍFICAS DE CIÊNCIAS HUMANAS E'),
]


def texto_do_pdf(caminho):
    import pypdf
    leitor = pypdf.PdfReader(caminho, strict=False)
    partes = []
    for i, pagina in enumerate(leitor.pages):
        partes.append(f'<<<PAGINA {i + 1}>>>')
        partes.append(pagina.extract_text() or '')
    return '\n'.join(partes).split('\n')


def cabecalho(linha):
    s = linha.strip()
    if not s or s.startswith('<<<PAGINA') or re.fullmatch(r'\d{1,3}', s):
        return True
    letras = [c for c in s if c.isalpha()]
    return len(letras) >= 3 and all(c.isupper() for c in letras) and not CODIGO.search(s)


def limpar(texto):
    texto = re.sub(r'\s+', ' ', texto.replace('\t', ' ')).strip()
    texto = re.sub(r'(\w)- (?=[a-zà-ú])', r'\1', texto)  # hifenização no fim da linha
    texto = re.sub(r'/ (?=\w)', '/', texto)  # "leitura/ escuta": quebra de linha depois da barra
    texto = re.sub(r'\b([B-DF-NP-WYZ]) (?=[a-zà-ú]{2})', r'\1', texto)  # kerning do PDF: "T erra" -> "Terra"
    texto = texto.replace(' ,', ',').replace(' .', '.').replace(' ;', ';')
    return unicodedata.normalize('NFC', texto)


def termina_frase(linha):
    return limpar(linha).endswith(('.', '.”', '."'))


def habilidades(linhas):
    ocorrencias = {}
    atual = None

    def guardar():
        if atual:
            ocorrencias.setdefault(atual['codigo'], []).append(atual)

    for linha in linhas:
        achados = list(CODIGO.finditer(linha))
        if achados:
            for i, m in enumerate(achados):
                fim = achados[i + 1].start() if i + 1 < len(achados) else len(linha)
                guardar()
                trecho = linha[m.end():fim]
                atual = {'codigo': m.group(1), 'partes': [trecho], 'fechada': termina_frase(trecho)}
            continue
        if atual and not atual['fechada'] and not cabecalho(linha):
            atual['partes'].append(linha)
            limite = SEM_PONTO.get(atual['codigo'])
            if termina_frase(linha) or (limite and len(atual['partes']) >= limite):
                atual['fechada'] = True
    guardar()

    resultado = {}
    for codigo, lista in ocorrencias.items():
        if not INTERESSE.match(codigo):
            continue
        textos = [limpar(' '.join(o['partes'])) for o in lista if o['fechada']]
        textos = [t for t in textos if len(t) > 20]
        if not textos:
            raise SystemExit(f'{codigo}: nenhuma ocorrência completa')
        contagem = {}
        for t in textos:
            contagem[t] = contagem.get(t, 0) + 1
        resultado[codigo] = sorted(contagem, key=lambda t: (-contagem[t], len(t)))[0]
    return resultado


def conferir_sequencias(dados):
    grupos = {}
    for codigo in dados:
        m = re.match(r'(E[FM]\d{2}[A-Z]{2,3})(\d+)$', codigo)
        grupos.setdefault(m.group(1), []).append(int(m.group(2)))
    for prefixo, numeros in grupos.items():
        if prefixo.startswith('EM'):
            continue  # no Ensino Médio a numeração é por competência (101, 102, 201...)
        faltam = sorted(set(range(1, max(numeros) + 1)) - set(numeros))
        if faltam:
            raise SystemExit(f'{prefixo}: faltam {faltam}')


def competencias_em(linhas):
    """Texto de cada "COMPETÊNCIA ESPECÍFICA N" das quatro áreas do Ensino Médio."""
    inicios = []
    for area, titulo in AREAS_EM:
        k = next(i for i, l in enumerate(linhas) if l.strip().startswith(titulo) and i > (inicios[-1][1] if inicios else 0))
        inicios.append((area, k))
    resultado = {}
    for j, (area, inicio) in enumerate(inicios):
        fim = inicios[j + 1][1] if j + 1 < len(inicios) else len(linhas)
        resultado[area] = {}
        i = inicio
        while i < fim:
            m = re.fullmatch(r'COMPETÊNCIA ESPECÍFICA (\d)\s*', linhas[i])
            if m:
                partes = []
                i += 1
                while i < fim and not cabecalho(linhas[i]):
                    partes.append(linhas[i])
                    if termina_frase(linhas[i]):
                        break
                    i += 1
                resultado[area][int(m.group(1))] = limpar(' '.join(partes))
            i += 1
    esperado = {'LGG': 7, 'MAT': 5, 'CNT': 3, 'CHS': 6}
    for area, n in esperado.items():
        if sorted(resultado[area]) != list(range(1, n + 1)):
            raise SystemExit(f'competências de {area}: {sorted(resultado[area])}')
    return resultado


def main(pdf, saida='public/core/bncc-dados.js'):
    linhas = texto_do_pdf(pdf)
    dados = habilidades(linhas)
    conferir_sequencias(dados)
    competencias = competencias_em(linhas)
    js = lambda v: json.dumps(v, ensure_ascii=False)
    corpo = [
        '// GERADO por scripts/bncc-extrair.py a partir do PDF oficial da BNCC. Não edite à mão.',
        '// Fonte: Base Nacional Comum Curricular (versão final), Ministério da Educação — http://basenacionalcomum.mec.gov.br/',
        '// Habilidades dos anos finais do Ensino Fundamental (6º ao 9º ano) e do Ensino Médio, com o texto oficial.',
        '',
        'export const FONTE_BNCC = ' + js({
            'documento': 'Base Nacional Comum Curricular (BNCC) — versão final',
            'orgao': 'Ministério da Educação',
            'url': 'http://basenacionalcomum.mec.gov.br/',
            'arquivo': 'BNCC_EI_EF_110518_versaofinal_site.pdf',
            'extraido_em': date.today().isoformat(),
        }) + ';',
        '',
        '/** [código, texto oficial] */',
        'export const HABILIDADES = [',
        *[f'  [{js(c)}, {js(dados[c])}],' for c in sorted(dados)],
        '];',
        '',
        '/** Competências específicas de cada área do Ensino Médio (texto oficial). */',
        'export const COMPETENCIAS_ESPECIFICAS_EM = {',
    ]
    for area in ('LGG', 'MAT', 'CNT', 'CHS'):
        corpo.append(f'  {area}: {{')
        corpo += [f'    {n}: {js(t)},' for n, t in sorted(competencias[area].items())]
        corpo.append('  },')
    corpo += ['};', '']
    open(saida, 'w', encoding='utf-8').write('\n'.join(corpo))
    print(f'{len(dados)} habilidades e {sum(len(v) for v in competencias.values())} competências em {saida}')


if __name__ == '__main__':
    main(*sys.argv[1:])
