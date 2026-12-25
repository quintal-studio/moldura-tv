"""Monta saida/Moldura.wgt: o app da TV com as fotos de fotos/ e as preferências de config.json.

As fotos do Estúdio têm versões prontas em fotos/tv e fotos/media. Uma foto posta à mão em fotos/ entra como está:
mande JPEG ou PNG de até 1920x1080.
"""
import json
import os
import zipfile

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAIDA = os.path.join(RAIZ, 'saida', 'Moldura.wgt')


def montar(pessoal=True, destino=SAIDA):
    """pessoal=False deixa de fora fotos/ e config.json: é o pacote que se publica."""
    app, fotos, lista, preferencias = os.path.join(RAIZ, 'app'), {}, [], {}
    if pessoal:
        pasta = os.path.join(RAIZ, 'fotos')
        nomes = sorted(os.listdir(pasta)) if os.path.isdir(pasta) else []
        for n in nomes:
            if n.lower().endswith(('.jpg', '.jpeg', '.png')) and not n.startswith('.'):
                # Nomes simples dentro do pacote: acentos e espaços atrapalham a assinatura em algumas TVs.
                par = {}
                for qual in ('tv', 'media'):
                    pronta = os.path.join(pasta, qual, n)
                    destino_foto = 'fotos/%s%02d%s' % ('media/' if qual == 'media' else '', len(lista) + 1, os.path.splitext(n)[1].lower())
                    if qual == 'media' and not os.path.isfile(pronta):
                        destino_foto = par['tv']
                    else:
                        fotos[destino_foto] = pronta if os.path.isfile(pronta) else os.path.join(pasta, n)
                    par[qual] = destino_foto
                lista.append(par)
        try:
            with open(os.path.join(RAIZ, 'config.json'), encoding='utf-8') as f:
                preferencias = json.load(f)
        except FileNotFoundError:
            pass
        except ValueError as e:
            raise ValueError('config.json tem um erro de escrita: %s' % e)
    config = 'window.CONFIG = %s;\n' % json.dumps({'fotos': lista, 'preferencias': preferencias}, ensure_ascii=True)
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    with zipfile.ZipFile(destino, 'w', zipfile.ZIP_DEFLATED) as z:
        for base, _, arquivos in sorted(os.walk(app)):
            for n in sorted(arquivos):
                caminho = os.path.join(base, n)
                rel = os.path.relpath(caminho, app).replace(os.sep, '/')
                if n.startswith('.') or rel == 'config.js':
                    continue
                z.write(caminho, rel)
        z.writestr('config.js', config)
        for rel, caminho in fotos.items():
            z.write(caminho, rel)
    return destino
