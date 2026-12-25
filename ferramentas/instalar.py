"""Instala saida/Moldura.wgt, já assinado, numa TV em modo desenvolvedor. Só Python, sem o sdb da Samsung.

A classe Sdb vem do Free My TV (tizen/install.py), Copyright (c) 2026 Free My TV contributors, licença MIT:
https://github.com/simbasjungles/free-my-tv. O texto da licença está em LICENCAS-DE-TERCEIROS.md.
"""
import os
import re
import socket
import struct
import sys
import time
import zipfile

from samsung import conferir_ip

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WGT = os.path.join(RAIZ, 'saida', 'Moldura.wgt')
PORT = 26101
MAX_DATA = 4096


class Sdb:
    """The pieces of the SDB wire protocol this needs: ADB's framing (a 24-byte header whose checksum is a byte sum),
    streams opened with OPEN, and every WRTE answered with OKAY before the next one."""

    def __init__(self, ip):
        self.sock = socket.create_connection((ip, PORT), timeout=15)
        self.buf = b''
        self.next_id = 1
        self.okay, self.inbox, self.closed = {}, {}, set()
        self.send(b'CNXN', 0x01000000, MAX_DATA, b'host::\0')
        cmd, _, max_data, data = self.read()
        if cmd != b'CNXN':
            raise ConnectionError('the TV answered %r instead of connecting' % cmd)
        self.max = min(max_data, MAX_DATA)
        self.banner = data.rstrip(b'\0').decode('utf-8', 'replace')

    def send(self, cmd, arg0, arg1, data=b''):
        c = struct.unpack('<I', cmd)[0]
        self.sock.sendall(struct.pack('<6I', c, arg0, arg1, len(data), sum(data) & 0xFFFFFFFF, c ^ 0xFFFFFFFF) + data)

    def _recv(self, n):
        while len(self.buf) < n:
            chunk = self.sock.recv(65536)
            if not chunk:
                raise ConnectionError('the TV closed the connection')
            self.buf += chunk
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def read(self):
        cmd, arg0, arg1, n, _, _ = struct.unpack('<6I', self._recv(24))
        return struct.pack('<I', cmd), arg0, arg1, self._recv(n) if n else b''

    def pump(self):
        """Reads one packet and files it under its stream: OKAY, data (answered with OKAY) or close."""
        cmd, remote, local, data = self.read()
        if cmd == b'OKAY':
            self.okay[local] = remote
        elif cmd == b'WRTE':
            self.inbox[local] = self.inbox.get(local, b'') + data
            self.send(b'OKAY', local, remote)
        elif cmd == b'CLSE':
            self.closed.add(local)

    def open(self, service):
        local, self.next_id = self.next_id, self.next_id + 1
        self.send(b'OPEN', local, 0, service.encode() + b'\0')
        while local not in self.okay:
            if local in self.closed:
                raise ConnectionError('the TV refused ' + service)
            self.pump()
        return local, self.okay.pop(local)

    def write(self, stream, data):
        local, remote = stream
        self.send(b'WRTE', local, remote, data)
        while local not in self.okay:
            if local in self.closed:
                raise ConnectionError('the TV closed the stream')
            self.pump()
        del self.okay[local]

    def read_until(self, stream, done, seconds):
        """The stream's text until done(text) is true, the TV closes it, or time runs out."""
        local = stream[0]
        end = time.time() + seconds
        while time.time() < end and local not in self.closed and not done(self.inbox.get(local, b'')):
            self.sock.settimeout(max(0.1, end - time.time()))
            try:
                self.pump()
            except socket.timeout:
                break
        self.sock.settimeout(15)
        return self.inbox.pop(local, b'')

    def shell(self, command, until=None, seconds=20):
        stream = self.open('shell:' + command)
        out = self.read_until(stream, lambda t: bool(until and re.search(until, t.decode('utf-8', 'replace'))), seconds)
        return out.decode('utf-8', 'replace')

    def capabilities(self):
        text = self.read_until(self.open('capability:'), lambda t: False, 5).decode('utf-8', 'replace')
        return dict(line.split(':', 1) for line in text.splitlines() if ':' in line)

    def push(self, path, data):
        """Copies data to path on the TV (sync SEND), then checks the TV's answer."""
        stream = self.open('sync:')
        spec = ('%s,%d' % (path, 0o100644)).encode()
        self.write(stream, b'SEND' + struct.pack('<I', len(spec)) + spec)
        step = self.max - 8
        for i in range(0, len(data), step):
            part = data[i:i + step]
            self.write(stream, b'DATA' + struct.pack('<I', len(part)) + part)
        self.write(stream, b'DONE' + struct.pack('<I', int(time.time())))
        answer = self.read_until(stream, lambda t: len(t) >= 8, 60)
        if answer[:4] != b'OKAY':
            raise ConnectionError('the TV didn\'t take the file: ' + answer[8:].decode('utf-8', 'replace'))
        self.send(b'WRTE', stream[0], stream[1], b'QUIT' + struct.pack('<I', 0))


def main(args):
    if len(args) != 1:
        sys.exit('Use: python3 moldura.py instalar IP_DA_TV')
    ip = conferir_ip(args[0])
    if not os.path.exists(WGT):
        sys.exit('Monte e assine o pacote primeiro: veja docs/INSTALACAO.md.')
    with zipfile.ZipFile(WGT) as z:
        if 'author-signature.xml' not in z.namelist():
            sys.exit('saida/Moldura.wgt não está assinado, e a TV só instala pacotes assinados. '
                     'O TizenBrew Installer assina e instala por você: veja docs/INSTALACAO.md.')
        etiqueta = re.search(r'<tizen:application[^>]*>', z.read('config.xml').decode('utf-8')).group(0)
    app = re.search(r'\bid="([^"]+)"', etiqueta).group(1)
    pacote = re.search(r'\bpackage="([^"]+)"', etiqueta).group(1)
    try:
        sdb = Sdb(ip)
        caps = sdb.capabilities()
        print('Conectado: Tizen %s. Copiando...' % caps.get('platform_version', '?'))
        remoto = caps.get('sdk_toolpath', '/home/owner/share/tmp/sdk_tools').rstrip('/') + '/Moldura.wgt'
        with open(WGT, 'rb') as f:
            sdb.push(remoto, f.read())
        print('Instalando...')
        saida = sdb.shell('0 vd_appinstall %s %s' % (pacote, remoto), r'spend time', 120)
        if 'install completed' not in saida:
            sys.exit('A TV não terminou a instalação. Ela disse:\n' + saida.strip())
        sdb.shell('0 was_execute ' + app, r'launched|spend time', 20)
    except OSError as e:
        sys.exit('Não consegui falar com a TV na porta %d (%s). Confira o modo desenvolvedor, o IP deste computador em '
                 '"Host PC IP" e se a TV foi reiniciada depois disso.' % (PORT, e))
    print('Instalado e aberto na TV.')
