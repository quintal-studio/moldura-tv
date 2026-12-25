"""Uma The Frame de mentira, com o jeito de responder do Modo Arte de 2021 e de 2022, para testar sem TV."""
import base64
import hashlib
import json
import re
import socket
import struct
import threading


class TVFalsa:
    def __init__(self, geracao=2022, aceita=True):
        self.geracao, self.aceita = geracao, aceita
        self.imagens, self.pedidos = {}, []
        self.ajustes = {'motion_timer': '15', 'motion_sensitivity': '2', 'brightness': '5'}
        self.arte, self.escolhida = 'off', None
        self.s = socket.create_server(('127.0.0.1', 0))
        self.porta = self.s.getsockname()[1]
        threading.Thread(target=self._aceitar, daemon=True).start()

    def fechar(self):
        self.s.close()

    def _aceitar(self):
        while True:
            try:
                c, _ = self.s.accept()
            except OSError:
                return
            threading.Thread(target=self._atender, args=(c,), daemon=True).start()

    @staticmethod
    def _ler(f):
        a, b = f.read(2)
        n = b & 127
        if n == 126:
            n = struct.unpack('>H', f.read(2))[0]
        elif n == 127:
            n = struct.unpack('>Q', f.read(8))[0]
        assert b & 128, 'o cliente precisa mascarar'
        m = f.read(4)
        return a & 15, bytes(x ^ m[i % 4] for i, x in enumerate(f.read(n)))

    def _atender(self, c):
        f = c.makefile('rb')
        cab = b''
        while not cab.endswith(b'\r\n\r\n'):
            linha = f.readline()
            if not linha:
                return
            cab += linha
        chave = re.search(rb'Sec-WebSocket-Key: (\S+)', cab).group(1)
        aceite = base64.b64encode(hashlib.sha1(chave + b'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest())
        c.sendall(b'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + aceite + b'\r\n\r\n')

        def quadro(op, d, fim=True):
            tam = bytes([len(d)]) if len(d) < 126 else b'\x7e' + struct.pack('>H', len(d))
            c.sendall(bytes([(128 if fim else 0) | op]) + tam + d)

        def mandar(o):
            d = json.dumps(o).encode()
            quadro(9, b'oi')                    # um ping no meio, como a TV faz
            quadro(1, d[:10], False)            # e a mensagem partida em dois quadros
            quadro(0, d[10:])

        def servico(**d):
            mandar({'event': 'd2d_service_message', 'data': json.dumps(d)})

        if not self.aceita:
            mandar({'event': 'ms.channel.unauthorized'})
            return
        mandar({'event': 'ms.channel.connect', 'data': {'token': '12345678'} if b'token=' not in cab else {}})
        while True:
            try:
                op, d = self._ler(f)
            except (ValueError, OSError, struct.error):
                return
            if op != 1:
                continue
            p = json.loads(json.loads(d)['params']['data'])
            self.pedidos.append(p)
            i, r = p['request_id'], p['request']
            servico(event='art_mode_changed', value='off', request_id='de-outro')   # ruído de outro cliente
            if r == 'get_artmode_settings':
                if self.geracao < 2022:
                    servico(event='error', error_code='-9', request_id=i)
                    continue
                servico(event=r, request_id=i, data=json.dumps([
                    {'item': k, 'value': v, 'valid_values': json.dumps(['off', '5', '15', '30'])} if k == 'motion_timer'
                    else {'item': k, 'value': v, 'min': '1', 'max': '3'} for k, v in self.ajustes.items()]))
            elif r[4:] in self.ajustes and r.startswith('get_'):
                servico(event=r, request_id=i, value=self.ajustes[r[4:]])
            elif r[4:] in self.ajustes and r.startswith('set_'):
                self.ajustes[r[4:]] = p['value']
                servico(event=r, request_id=i, value=p['value'])
            elif r == 'set_artmode_status':
                self.arte = p['value']
                servico(event='art_mode_changed', status=p['value'])   # sem o id do pedido, como em 2021
            elif r == 'send_image':
                porta = socket.create_server(('127.0.0.1', 0))
                servico(event='ready_to_use', request_id=i, conn_info=json.dumps(
                    {'ip': '203.0.113.9', 'port': str(porta.getsockname()[1]), 'key': 'segredo'}))
                x, _ = porta.accept()
                g = x.makefile('rb')
                info = json.loads(g.read(struct.unpack('>I', g.read(4))[0]))
                assert info['secKey'] == 'segredo'
                self.imagens['MY_F0001'] = g.read(info['fileLength'])
                x.close()
                porta.close()
                servico(event='image_added', content_id='MY_F0001', **({'request_id': i} if self.geracao < 2022 else {}))
            elif r == 'select_image':
                self.escolhida = p['content_id']
                servico(event='image_selected', content_id=p['content_id'])
