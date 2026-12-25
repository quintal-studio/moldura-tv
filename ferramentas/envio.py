"""Entrega as fotos do Estúdio, e a chave do TMDB se houver, ao app da TV, pela rede de casa.

Só existe enquanto a janela de envio está aberta (10 minutos), só lê, só atende endereços da rede local e só mostra
as fotos a quem traz o código de 6 números que aparece no Estúdio. Dez códigos errados fecham a janela.
"""
import hmac
import http.server
import ipaddress
import json
import os
import re
import secrets
import socket
import threading

PORTA, DURACAO, TENTATIVAS = 8766, 600, 10


def endereco(tv=''):
    """O endereço deste computador na rede. Um connect UDP só escolhe a rota: nada é enviado."""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect((tv or '10.255.255.255', 9))
        return s.getsockname()[0]
    except OSError:
        return ''
    finally:
        s.close()


class Envio:
    def __init__(self, pasta, ids, porta=PORTA, duracao=DURACAO, chave=''):
        self.pasta, self.ids, self.chave = pasta, list(ids), chave
        self.codigo = '%06d' % secrets.randbelow(10 ** 6)
        self.erros, self.levadas, self.levou_chave, self.aberto = 0, set(), False, True
        self._trava = threading.Lock()
        envio = self

        class Pedidos(http.server.BaseHTTPRequestHandler):
            timeout = 20

            def do_GET(self):
                envio._atender(self)

            def log_message(self, *_):
                pass

        self.servidor = http.server.ThreadingHTTPServer(('0.0.0.0', porta), Pedidos)
        self.servidor.daemon_threads = True
        self.porta = self.servidor.server_address[1]
        threading.Thread(target=self.servidor.serve_forever, daemon=True).start()
        self._fim = threading.Timer(duracao, self.fechar)
        self._fim.daemon = True
        self._fim.start()

    def fechar(self):
        with self._trava:
            if not self.aberto:
                return
            self.aberto = False
        self._fim.cancel()
        threading.Thread(target=lambda: (self.servidor.shutdown(), self.servidor.server_close()), daemon=True).start()

    def _atender(self, p):
        def responder(codigo, corpo, tipo='text/plain'):
            p.send_response(codigo)
            p.send_header('Content-Type', tipo)
            p.send_header('Content-Length', str(len(corpo)))
            p.send_header('Access-Control-Allow-Origin', '*')   # o app da TV não tem uma origem http; o código é a proteção
            p.send_header('Cache-Control', 'no-store')
            p.send_header('X-Content-Type-Options', 'nosniff')
            p.end_headers()
            p.wfile.write(corpo)

        if not self.aberto or not ipaddress.ip_address(p.client_address[0]).is_private:
            responder(403, b'')
            return
        if p.path == '/ola':
            responder(200, b'moldura')
            return
        m = re.match(r'^/([0-9]{1,6})/(?:(lista|chave)|(tv|media)/([0-9a-f]{16}))$', p.path)
        if not m:
            responder(404, b'')
            return
        with self._trava:
            certo = self.erros < TENTATIVAS and hmac.compare_digest(m.group(1), self.codigo)
            self.erros += not certo
            esgotou = self.erros >= TENTATIVAS
        if not certo:
            responder(403, b'')
            if esgotou:
                self.fechar()
            return
        if m.group(2) == 'chave':
            responder(200, self.chave.encode())
            self.levou_chave = True
            return
        if m.group(2):
            responder(200, json.dumps(self.ids).encode(), 'application/json')
            return
        qual, foto = m.group(3), m.group(4)
        if foto not in self.ids:
            responder(404, b'')
            return
        with open(os.path.join(self.pasta, qual, foto + '.jpg'), 'rb') as f:
            responder(200, f.read(), 'image/jpeg')
        if qual == 'media':
            self.levadas.add(foto)
