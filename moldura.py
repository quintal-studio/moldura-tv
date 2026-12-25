#!/usr/bin/env python3
"""Moldura: o Estúdio de telas de bloqueio, no computador.

    python3 moldura.py                    # abre o Estúdio no navegador
    python3 moldura.py procurar           # lista as TVs Samsung da rede
    python3 moldura.py montar             # monta saida/Moldura.wgt, o app da TV, com as fotos de fotos/
    python3 moldura.py montar --publico   # o mesmo, sem nada pessoal, para publicar
    python3 moldura.py instalar IP        # instala um pacote já assinado (veja docs/INSTALACAO.md)

O Estúdio só atende este computador (127.0.0.1). Fora dele, fala com a TV, na rede local; com o site do museu, quando se
manda uma obra em 4K; e, por 10 minutos e com um código, entrega as suas fotos ao app da TV (ferramentas/envio.py).
"""
import hashlib
import http.server
import json
import os
import re
import struct
import sys
import threading
import urllib.error
import urllib.parse
import urllib.request
import webbrowser

RAIZ = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(RAIZ, 'ferramentas'))
import envio       # noqa: E402
import montar      # noqa: E402
import samsung     # noqa: E402

PORTA = 8765
DADOS = os.path.join(RAIZ, 'dados', 'tv.json')
FOTOS = os.path.join(RAIZ, 'fotos')
CONFIG = os.path.join(RAIZ, 'config.json')
ORIGINAIS = os.path.join(RAIZ, 'dados', 'originais')
MUSEUS = ('images.metmuseum.org', 'upload.wikimedia.org', 'thumb.wikimedia.org')
MAXIMO = 40 * 1024 * 1024
TIPOS = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
         '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg'}
ARQUIVOS = {'/': 'estudio/index.html', '/estudio.js': 'estudio/estudio.js', '/estudio.css': 'estudio/estudio.css',
            '/cenas.js': 'app/cenas.js', '/obras.js': 'app/obras.js', '/icon.png': 'app/icon.png'}
for _n in ('Light', 'Regular', 'SemiBold'):
    ARQUIVOS['/fontes/Inter-%s.woff2' % _n] = 'app/fontes/Inter-%s.woff2' % _n
_envio = None
_trava = threading.Lock()   # a TV não gosta de dois pedidos de arte ao mesmo tempo


def ler_tv():
    try:
        with open(DADOS, encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def guardar_tv(d):
    os.makedirs(os.path.dirname(DADOS), exist_ok=True)
    fd = os.open(DADOS, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)   # o token controla a TV: só para este usuário
    with os.fdopen(fd, 'w', encoding='utf-8') as f:
        json.dump(d, f)


def a_tv():
    d = ler_tv()
    if not d.get('token'):
        raise samsung.ErroTV('Conecte a TV primeiro.')
    return samsung.TV(d['ip'], d['token'])


def ler_config():
    try:
        with open(CONFIG, encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def guardar_chave(chave):
    """A chave gratuita do TMDB, conferida com o próprio TMDB. Vazia: apaga."""
    if chave:
        if not re.match(r'^[0-9a-f]{32}$', chave):
            raise samsung.ErroTV('Essa não parece a chave. É a "Chave da API", com 32 letras e números.')
        try:
            urllib.request.urlopen(urllib.request.Request('https://api.themoviedb.org/3/configuration?api_key=' + chave, headers={'User-Agent': 'moldura-tv/1.0'}), timeout=15).close()
        except urllib.error.HTTPError as e:
            raise samsung.ErroTV('O TMDB não aceitou essa chave.' if e.code == 401 else 'O TMDB não respondeu. Tente de novo.')
        except OSError:
            raise samsung.ErroTV('O TMDB não respondeu. Tente de novo.')
    d = ler_config()
    d['tmdb'] = chave
    fd = os.open(CONFIG, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, indent=1)


def listar_fotos():
    """As fotos do Estúdio, da mais nova para a mais antiga. Cada uma tem três tamanhos: 4K, tv/ e media/."""
    pasta = os.path.join(FOTOS, 'media')
    ids = [n[:-4] for n in os.listdir(pasta) if re.match(r'^[0-9a-f]{16}\.jpg$', n)] if os.path.isdir(pasta) else []
    return sorted(ids, key=lambda i: (-os.path.getmtime(os.path.join(pasta, i + '.jpg')), i))


def guardar_foto(corpo):
    """O navegador manda os três JPEGs num pedido só: três tamanhos (uint32) e os bytes de cada um."""
    if len(corpo) < 12:
        raise samsung.ErroTV('A foto não chegou inteira.')
    tamanhos, partes, i = struct.unpack('>3I', corpo[:12]), [], 12
    for t in tamanhos:
        partes.append(corpo[i:i + t])
        i += t
    if i != len(corpo) or not all(p.startswith(b'\xff\xd8\xff') for p in partes):
        raise samsung.ErroTV('A foto não chegou inteira.')
    foto = hashlib.sha256(partes[1]).hexdigest()[:16]
    for pasta, p in zip(('', 'tv', 'media'), partes):
        os.makedirs(os.path.join(FOTOS, pasta), exist_ok=True)
        with open(os.path.join(FOTOS, pasta, foto + '.jpg'), 'wb') as f:
            f.write(p)
    return foto


def apagar_foto(foto):
    if foto not in listar_fotos():
        raise samsung.ErroTV('Essa foto já não está aqui.')
    for pasta in ('media', 'tv', ''):
        try:
            os.remove(os.path.join(FOTOS, pasta, foto + '.jpg'))
        except FileNotFoundError:
            pass


def original(obra):
    """A imagem do museu em alta, baixada na primeira vez que a obra vai para o Modo Arte."""
    with open(os.path.join(RAIZ, 'app', 'obras.js'), encoding='utf-8') as f:
        t = f.read()
    o = {x['id']: x for x in json.loads(t[t.index('= ') + 2:t.rindex(';')])}.get(obra)
    if not o or urllib.parse.urlparse(o['original']).hostname not in MUSEUS:
        raise samsung.ErroTV('Obra desconhecida.')
    arq = os.path.join(ORIGINAIS, obra + '.jpg')
    if not os.path.exists(arq):
        try:
            with urllib.request.urlopen(urllib.request.Request(o['original'], headers={'User-Agent': 'moldura-tv/1.0'}), timeout=60) as r:
                b = r.read(MAXIMO)
        except OSError:
            raise samsung.ErroTV('O site do museu não respondeu.')
        if not b.startswith(b'\xff\xd8\xff'):
            raise samsung.ErroTV('O site do museu não mandou a imagem.')
        os.makedirs(ORIGINAIS, exist_ok=True)
        with open(arq, 'wb') as f:
            f.write(b)
    return arq


def acao(nome, corpo):
    """Cada botão do Estúdio."""
    global _envio
    if nome == 'situacao':
        d = ler_tv()
        return {'ip': d.get('ip', ''), 'nome': d.get('nome', ''), 'pareada': bool(d.get('token')), 'tem_chave': bool(ler_config().get('tmdb'))}
    if nome == 'procurar':
        return {'tvs': samsung.procurar()}
    if nome == 'fotos':
        return {'fotos': listar_fotos()}
    if nome == 'guardar-foto':
        return {'id': guardar_foto(corpo)}
    if nome == 'apagar-foto':
        apagar_foto(json.loads(corpo.decode('utf-8')).get('id', ''))
        return {'fotos': listar_fotos()}
    if nome == 'abrir-envio':
        if not listar_fotos() and not ler_config().get('tmdb'):
            raise samsung.ErroTV('Adicione uma foto primeiro.')
        if _envio:
            _envio.fechar()
            _envio.servidor.socket.close()   # a porta fica livre já para a próxima janela
        try:
            _envio = envio.Envio(FOTOS, listar_fotos(), chave=ler_config().get('tmdb', ''))
        except OSError:
            raise samsung.ErroTV('A porta %d está em uso. Espere alguns segundos e tente de novo.' % envio.PORTA)
        return {'codigo': _envio.codigo, 'endereco': envio.endereco(ler_tv().get('ip', '')), 'total': len(_envio.ids)}
    if nome == 'chave-tmdb':
        guardar_chave(str(json.loads(corpo.decode('utf-8')).get('chave', '')).strip())
        return {}
    if nome == 'envio':
        return {'levou_chave': bool(_envio and _envio.levou_chave and _envio.chave), 'aberto': bool(_envio and _envio.aberto), 'levadas': len(_envio.levadas) if _envio else 0, 'total': len(_envio.ids) if _envio else 0}
    if nome == 'montar':
        return {'arquivo': os.path.relpath(montar.montar(), RAIZ)}
    with _trava:
        if nome == 'enviar':
            if not corpo.startswith(b'\xff\xd8\xff'):
                raise samsung.ErroTV('A imagem não chegou como JPEG.')
            with a_tv().arte() as arte:
                cid = arte.enviar_imagem(corpo)
                recusou = bool(cid) and arte.mostrar(cid) is False
                return {'id': '' if recusou else cid}
        d = json.loads(corpo.decode('utf-8') or '{}')
        if nome == 'conectar':
            tv = samsung.TV(d.get('ip', ''))
            info = tv.info()
            tv.parear()
            if not tv.token:
                raise samsung.ErroTV('A TV aceitou a conexão, mas não deu a permissão. Tente de novo com a TV fora do Modo Arte.')
            guardar_tv({'ip': tv.ip, 'nome': info['nome'], 'token': tv.token})
            return info
        if nome == 'ajustes':
            with a_tv().arte() as arte:
                return {'ajustes': arte.ajustes()}
        if nome == 'ajustar':
            with a_tv().arte() as arte:
                for k, v in d.items():
                    arte.ajustar(k, v)
                return {'ajustes': arte.ajustes()}
        if nome == 'modo-arte':
            with a_tv().arte() as arte:
                arte.ligar(True)
            return {}
    raise samsung.ErroTV('Ação desconhecida.')


class Pedidos(http.server.BaseHTTPRequestHandler):
    def _daqui(self):
        """Só a página do Estúdio, neste computador: outro site aberto no navegador não pode mandar na TV."""
        porta = self.server.server_address[1]
        hosts = ('127.0.0.1:%d' % porta, 'localhost:%d' % porta)
        origem = self.headers.get('Origin')
        return self.headers.get('Host') in hosts and (origem is None or origem in tuple('http://' + h for h in hosts))

    def _responder(self, codigo, corpo, tipo):
        self.send_response(codigo)
        self.send_header('Content-Type', tipo)
        self.send_header('Content-Length', str(len(corpo)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        self.wfile.write(corpo)

    def _json(self, codigo, d):
        self._responder(codigo, json.dumps(d).encode(), 'application/json')

    def do_GET(self):
        caminho, arq = self.path.split('?')[0], None
        if self._daqui():
            arq = ARQUIVOS.get(caminho)
            foto = re.match(r'^/foto/(media/)?([0-9a-f]{16})\.jpg$', caminho)
            if re.match(r'^/arte/(media/)?[a-z]+\.jpg$', caminho):
                arq = 'app' + caminho
            elif foto and foto.group(2) in listar_fotos():
                arq = os.path.join(FOTOS, foto.group(1) or '', foto.group(2) + '.jpg')
            elif re.match(r'^/original/[a-z]+\.jpg$', caminho):
                try:
                    arq = original(caminho[10:-4])
                except samsung.ErroTV as e:
                    self._json(502, {'erro': str(e)})
                    return
        if not arq or not os.path.isfile(os.path.join(RAIZ, arq)):
            self._json(404, {'erro': 'Não existe.'})
            return
        with open(os.path.join(RAIZ, arq), 'rb') as f:
            self._responder(200, f.read(), TIPOS[os.path.splitext(arq)[1]])

    def do_POST(self):
        m = re.match(r'^/api/([a-z-]+)$', self.path)
        try:
            n = int(self.headers.get('Content-Length', '0'))
        except ValueError:
            n = -1
        if not self._daqui() or self.headers.get('X-Moldura') != '1' or not m or not 0 <= n <= MAXIMO:
            self.close_connection = True
            self._json(403, {'erro': 'Pedido recusado.'})
            return
        corpo = self.rfile.read(n)
        try:
            self._json(200, acao(m.group(1), corpo))
        except samsung.ErroTV as e:
            self._json(502, {'erro': str(e)})
        except (OSError, ValueError) as e:
            self._json(500, {'erro': 'Algo deu errado: %s' % e})

    def log_message(self, *_):
        pass


def estudio(abrir=True):
    try:
        s = http.server.ThreadingHTTPServer(('127.0.0.1', PORTA), Pedidos)
    except OSError:
        sys.exit('A porta %d já está em uso. O Estúdio já está aberto? http://localhost:%d' % (PORTA, PORTA))
    print('Estúdio aberto em http://localhost:%d (Ctrl+C para fechar)' % PORTA, flush=True)
    if abrir:
        webbrowser.open('http://localhost:%d' % PORTA)
    try:
        s.serve_forever()
    except KeyboardInterrupt:
        print()


def main(args):
    if not args or args == ['--sem-navegador']:
        estudio(not args)
    elif args == ['procurar']:
        tvs = samsung.procurar()
        for t in tvs:
            print('%-16s %s  %s%s' % (t['ip'], t['nome'], t['modelo'], '  (The Frame)' if t['frame'] else ''))
        if not tvs:
            print('Nenhuma TV Samsung respondeu. Ligue a TV e confira se ela está na mesma rede.')
    elif args == ['montar']:
        print('Pronto: ' + os.path.relpath(montar.montar(), RAIZ) + ' (sem assinatura; veja docs/INSTALACAO.md)')
    elif args == ['montar', '--publico']:
        print('Pronto: ' + os.path.relpath(montar.montar(pessoal=False), RAIZ) + ', sem fotos nem preferências suas')
    elif args and args[0] == 'instalar':
        import instalar
        instalar.main(args[1:])
    else:
        sys.exit(__doc__)


if __name__ == '__main__':
    try:
        main(sys.argv[1:])
    except samsung.ErroTV as e:
        sys.exit(str(e))
