"""Conversa com a The Frame pela rede local: pareamento, Modo Arte, envio de telas e sensor de movimento.

Só a biblioteca padrão do Python 3.8+. A Samsung não documenta este protocolo; o que se sabe dele vem da comunidade,
em especial de github.com/xchwarze/samsung-tv-ws-api e do fork de Nick Waterton. O código daqui é próprio.
"""
import base64
import ipaddress
import json
import os
import random
import socket
import ssl
import struct
import time
import urllib.parse
import urllib.request
import uuid

NOME = base64.b64encode(b'Moldura').decode()
CANAL_ARTE = 'com.samsung.art-app'
CANAL_CONTROLE = 'samsung.remote.control'


class ErroTV(Exception):
    """Um problema com a TV, já escrito para a pessoa ler."""


def conferir_ip(ip):
    try:
        e = ipaddress.ip_address(str(ip).strip())
    except ValueError:
        raise ErroTV('"%s" não é um endereço IP. Veja o da TV em Configurações > Conexão > Rede > Status da Rede.' % ip)
    if e.version != 4 or not e.is_private:
        raise ErroTV('%s não é um endereço da sua rede local.' % e)
    return str(e)


def _tls():
    # A TV usa um certificado próprio, que nenhuma autoridade assina. A conexão não sai da rede local.
    c = ssl.create_default_context()
    c.check_hostname = False
    c.verify_mode = ssl.CERT_NONE
    return c


class Canal:
    """Um cliente WebSocket (RFC 6455) do tamanho de que isto precisa."""

    def __init__(self, ip, porta, seguro, canal, token='', espera=10):
        self.buf = b''
        self.partes = []
        bruto = socket.create_connection((ip, porta), timeout=espera)
        try:
            self.s = _tls().wrap_socket(bruto, server_hostname=ip) if seguro else bruto
            caminho = '/api/v2/channels/%s?name=%s' % (canal, urllib.parse.quote(NOME))
            if token:
                caminho += '&token=' + urllib.parse.quote(token)
            chave = base64.b64encode(os.urandom(16)).decode()
            self.s.sendall(('GET %s HTTP/1.1\r\nHost: %s:%d\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n'
                            'Sec-WebSocket-Key: %s\r\nSec-WebSocket-Version: 13\r\n\r\n'
                            % (caminho, ip, porta, chave)).encode())
            while b'\r\n\r\n' not in self.buf:
                self._mais()
            cabecalho, self.buf = self.buf.split(b'\r\n\r\n', 1)
            if b' 101 ' not in cabecalho.split(b'\r\n')[0] + b' ':
                raise ErroTV('A TV recusou a conexão: ' + cabecalho.split(b'\r\n')[0].decode('latin-1'))
        except BaseException:
            bruto.close()
            raise

    def _mais(self):
        dados = self.s.recv(65536)
        if not dados:
            raise ConnectionError('a TV fechou a conexão')
        self.buf += dados

    def _quadro(self, op, dados):
        n = len(dados)
        cab = bytes([0x80 | op])
        if n < 126:
            cab += bytes([0x80 | n])
        elif n < 65536:
            cab += bytes([0x80 | 126]) + struct.pack('>H', n)
        else:
            cab += bytes([0x80 | 127]) + struct.pack('>Q', n)
        m = os.urandom(4)
        self.s.sendall(cab + m + bytes(b ^ m[i % 4] for i, b in enumerate(dados)))

    def enviar(self, objeto):
        self._quadro(1, json.dumps(objeto).encode())

    def _ler_quadro(self):
        """(fim, op, dados) quando há um quadro inteiro no buffer; None se falta chegar. Nada se perde num timeout."""
        b = self.buf
        if len(b) < 2:
            return None
        n, pos = b[1] & 127, 2
        if n == 126:
            if len(b) < 4:
                return None
            n, pos = struct.unpack('>H', b[2:4])[0], 4
        elif n == 127:
            if len(b) < 10:
                return None
            n, pos = struct.unpack('>Q', b[2:10])[0], 10
        if len(b) < pos + n:
            return None
        self.buf = b[pos + n:]
        return bool(b[0] & 128), b[0] & 15, b[pos:pos + n]

    def receber(self, prazo):
        """A próxima mensagem JSON. socket.timeout quando passa do prazo (time.monotonic)."""
        while True:
            q = self._ler_quadro()
            if q is None:
                falta = prazo - time.monotonic()
                if falta <= 0:
                    raise socket.timeout()
                self.s.settimeout(falta)
                self._mais()
                continue
            fim, op, dados = q
            if op == 9:
                self._quadro(10, dados)
            elif op == 8:
                raise ConnectionError('a TV fechou a conexão')
            elif op in (0, 1, 2):
                self.partes.append(dados)
                if fim:
                    tudo, self.partes = b''.join(self.partes), []
                    try:
                        return json.loads(tudo.decode('utf-8'))
                    except ValueError:
                        continue

    def fechar(self):
        try:
            self.s.close()
        except OSError:
            pass


def _json(v, padrao):
    """Vários campos da TV são JSON dentro de texto."""
    if isinstance(v, str):
        try:
            return json.loads(v)
        except ValueError:
            return padrao
    return padrao if v is None else v


class TV:
    def __init__(self, ip, token=''):
        self.ip = conferir_ip(ip)
        self.token = token
        self.portas = (8001, 8002)   # trocadas só nos testes
        self.tls = True

    def info(self):
        """O que a TV diz de si, sem parear."""
        try:
            with urllib.request.urlopen('http://%s:%d/api/v2/' % (self.ip, self.portas[0]), timeout=5) as r:
                d = json.loads(r.read().decode('utf-8')).get('device', {})
        except (OSError, ValueError):
            raise ErroTV('A TV não respondeu em %s. Ela precisa estar ligada e na mesma rede deste computador.' % self.ip)
        return {'ip': self.ip, 'nome': d.get('name', ''), 'modelo': d.get('modelName', ''),
                'frame': d.get('FrameTVSupport') == 'true', 'sistema': d.get('OS', '')}

    def _abrir(self, canal, espera):
        try:
            c = Canal(self.ip, self.portas[1], self.tls, canal, self.token)
        except OSError:
            raise ErroTV('A TV não abriu a conexão segura (porta 8002). Ligue a TV fora do Modo Arte e tente de novo.')
        prazo = time.monotonic() + espera
        try:
            while True:
                m = c.receber(prazo)
                ev = m.get('event')
                if ev in ('ms.channel.unauthorized', 'ms.channel.timeOut'):
                    raise ErroTV('A TV não autorizou o Moldura. Pareie de novo e escolha Permitir na TV. Se o aviso não aparecer: '
                                 'Configurações > Conexão > Gerenciador de Conexão de Dispositivo.')
                if ev == 'ms.channel.connect':
                    novo = (m.get('data') or {}).get('token')
                    if novo:
                        self.token = str(novo)
                    return c
        except socket.timeout:
            c.fechar()
            raise ErroTV('A TV não respondeu a tempo. Se um pedido de permissão apareceu nela, escolha Permitir e tente de novo.')
        except ConnectionError:
            c.fechar()
            raise ErroTV('A TV fechou a conexão. Espere alguns segundos e tente de novo.')
        except ErroTV:
            c.fechar()
            raise

    def parear(self):
        """Abre o canal do controle remoto, o único que mostra o pedido de permissão em todos os modelos."""
        self._abrir(CANAL_CONTROLE, 60).fechar()
        return self.token

    def arte(self):
        return Arte(self)


class Arte:
    """O canal do Modo Arte. Use com `with`."""

    def __init__(self, tv):
        self.tv = tv
        self.c = tv._abrir(CANAL_ARTE, 15)

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.c.fechar()

    def _mandar(self, pedido, **campos):
        i = str(uuid.uuid4())
        dados = dict(campos, request=pedido, id=i, request_id=i)
        self.c.enviar({'method': 'ms.channel.emit', 'params': {'event': 'art_app_request', 'to': 'host', 'data': json.dumps(dados)}})
        return i

    def _esperar(self, serve, pedido, i, segundos):
        prazo = time.monotonic() + segundos
        while True:
            try:
                m = self.c.receber(prazo)
            except socket.timeout:
                raise ErroTV('A TV não respondeu ao pedido "%s". O serviço de arte pode estar ocupado ou não ter essa função.' % pedido)
            except ConnectionError:
                raise ErroTV('A TV fechou a conexão durante "%s". Tente de novo.' % pedido)
            if m.get('event') != 'd2d_service_message':
                continue
            d = _json(m.get('data'), {})
            meu = (d.get('request_id') or d.get('id')) == i
            if meu and d.get('event') == 'error':
                raise ErroTV('A TV recusou "%s" (erro %s).' % (pedido, d.get('error_code', '?')))
            if serve(d, meu):
                return d

    def pedir(self, pedido, segundos=6, **campos):
        i = self._mandar(pedido, **campos)
        return self._esperar(lambda d, meu: meu, pedido, i, segundos)

    def versao(self):
        try:
            return self.pedir('api_version', 4).get('version', '')      # 2022 em diante
        except ErroTV:
            return self.pedir('get_api_version', 4).get('version', '')  # até 2021

    def estado(self):
        return self.pedir('get_artmode_status').get('value', '')

    def ligar(self, ligado=True):
        v = 'on' if ligado else 'off'
        i = self._mandar('set_artmode_status', value=v)
        # Uns modelos respondem ao pedido; outros só avisam que o modo mudou.
        self._esperar(lambda d, meu: meu or (d.get('event') == 'art_mode_changed' and (d.get('status') or d.get('value')) == v),
                      'set_artmode_status', i, 8)

    def ajustes(self):
        """{'motion_timer': {...}, 'motion_sensitivity': {...}, 'brightness': {...}}, com os valores que a TV aceita."""
        nomes = ('motion_timer', 'motion_sensitivity', 'brightness')
        saida = {}
        try:
            for item in _json(self.pedir('get_artmode_settings').get('data'), []):
                if item.get('item') in nomes:
                    saida[item['item']] = item
        except ErroTV:
            pass
        if not saida:   # até 2021 cada ajuste tem o seu pedido
            for n in nomes:
                try:
                    saida[n] = self.pedir('get_' + n, 4)
                except ErroTV:
                    pass
        limpo = {}
        for n, item in saida.items():
            valores = _json(item.get('valid_values'), None)
            limpo[n] = {'valor': str(item.get('value', '')), 'min': item.get('min'), 'max': item.get('max'),
                        'valores': [str(v) for v in valores] if isinstance(valores, list) else None}
        return limpo

    def ajustar(self, nome, valor):
        if nome not in ('motion_timer', 'motion_sensitivity', 'brightness'):
            raise ErroTV('Ajuste desconhecido: %s' % nome)
        self.pedir('set_' + nome, value=str(valor))

    def enviar_imagem(self, dados, tipo='jpg'):
        """Manda a imagem sem passe-partout. Devolve o content_id que a TV deu a ela."""
        i = str(uuid.uuid4())
        campos = {'request': 'send_image', 'file_type': tipo, 'id': i, 'request_id': i, 'matte_id': 'none',
                  'portrait_matte_id': 'none', 'file_size': len(dados), 'image_date': time.strftime('%Y:%m:%d %H:%M:%S'),
                  'conn_info': {'d2d_mode': 'socket', 'connection_id': random.randrange(2 ** 32), 'id': i}}
        self.c.enviar({'method': 'ms.channel.emit', 'params': {'event': 'art_app_request', 'to': 'host', 'data': json.dumps(campos)}})
        r = self._esperar(lambda d, meu: d.get('event') == 'ready_to_use' and (meu or not (d.get('request_id') or d.get('id'))),
                          'send_image', i, 15)
        con = _json(r.get('conn_info'), {})
        if not all(k in con for k in ('ip', 'port', 'key')):
            raise ErroTV('A TV não disse por onde receber a imagem.')
        cab = json.dumps({'num': 0, 'total': 1, 'fileLength': len(dados), 'fileName': 'moldura', 'fileType': tipo,
                          'secKey': con['key'], 'version': '0.0.1'}).encode('ascii')
        try:
            # Sempre para a própria TV, qualquer que seja o endereço da resposta.
            if con.get('secured'):
                time.sleep(0.5)   # a porta segura demora um instante para abrir
            s = socket.create_connection((self.tv.ip, int(con['port'])), timeout=20)
            try:
                if con.get('secured'):
                    s = _tls().wrap_socket(s, server_hostname=self.tv.ip)
                s.sendall(struct.pack('>I', len(cab)) + cab + dados)
            finally:
                s.close()
        except OSError as e:
            raise ErroTV('O envio da imagem parou no meio (%s). Tente de novo.' % e)
        r = self._esperar(lambda d, meu: d.get('event') == 'image_added' and (meu or not (d.get('request_id') or d.get('id'))),
                          'image_added', i, 40)
        return r.get('content_id', '')

    def mostrar(self, content_id):
        self._mandar('select_image', category_id=None, content_id=content_id, show=True)
        # Muitos modelos não respondem a este pedido; o aviso, quando vem, chega logo.
        prazo = time.monotonic() + 3
        try:
            while True:
                d = _json(self.c.receber(prazo).get('data'), {})
                if isinstance(d, dict) and d.get('event') in ('image_selected', 'error'):
                    return d['event'] == 'image_selected'
        except (socket.timeout, ConnectionError):
            return None


def procurar(segundos=3):
    """As TVs Samsung que respondem a SSDP nesta rede."""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    s.setsockopt(socket.IPPROTO_IP, socket.IP_MULTICAST_TTL, 2)
    pedido = ('M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\nMAN: "ssdp:discover"\r\nMX: 2\r\n'
              'ST: urn:samsung.com:device:RemoteControlReceiver:1\r\n\r\n').encode()
    ips, fim = set(), time.monotonic() + segundos
    try:
        s.sendto(pedido, ('239.255.255.250', 1900))
        s.sendto(pedido.replace(b'urn:samsung.com:device:RemoteControlReceiver:1', b'urn:schemas-upnp-org:device:MediaRenderer:1'),
                 ('239.255.255.250', 1900))
        while time.monotonic() < fim:
            s.settimeout(max(0.05, fim - time.monotonic()))
            ips.add(s.recvfrom(4096)[1][0])
    except OSError:
        pass
    finally:
        s.close()
    achadas = []
    for ip in sorted(ips):
        try:
            achadas.append(TV(ip).info())
        except ErroTV:
            pass   # outro aparelho da casa
    return achadas
