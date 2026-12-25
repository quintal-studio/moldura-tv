import http.client
import http.server
import json
import os
import struct
import sys
import tempfile
import threading
import time
import unittest
import zipfile
from unittest import mock

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [RAIZ, os.path.join(RAIZ, 'testes')]
import moldura  # noqa: E402  (põe ferramentas/ no caminho)
import envio    # noqa: E402
import montar   # noqa: E402
import samsung  # noqa: E402
from tv_falsa import TVFalsa  # noqa: E402


def ligada(falsa, token='12345678'):
    tv = samsung.TV('127.0.0.1', token)
    tv.portas, tv.tls = (falsa.porta, falsa.porta), False
    return tv


class Protocolo(unittest.TestCase):
    def falsa(self, *a, **k):
        f = TVFalsa(*a, **k)
        self.addCleanup(f.fechar)
        return f

    def test_parear_guarda_o_token(self):
        self.assertEqual(ligada(self.falsa(), '').parear(), '12345678')

    def test_recusa_vira_mensagem_clara(self):
        with self.assertRaisesRegex(samsung.ErroTV, 'Permitir'):
            ligada(self.falsa(aceita=False), '').parear()

    def test_envia_a_imagem_inteira_e_mostra(self):
        for ano in (2021, 2022):
            f, imagem = self.falsa(ano), os.urandom(300000)
            with ligada(f).arte() as a:
                cid = a.enviar_imagem(imagem)
                self.assertTrue(a.mostrar(cid))
            self.assertEqual(f.imagens[cid], imagem)
            self.assertEqual(f.escolhida, cid)
            self.assertEqual(f.pedidos[0]['matte_id'], 'none')

    def test_sensor_nas_duas_geracoes(self):
        for ano in (2021, 2022):
            f = self.falsa(ano)
            with ligada(f).arte() as a:
                a.ajustar('motion_timer', '30')
                a.ajustar('motion_sensitivity', '3')
                lido = a.ajustes()
            self.assertEqual((lido['motion_timer']['valor'], lido['motion_sensitivity']['valor']), ('30', '3'))
            self.assertEqual(lido['motion_timer']['valores'], ['off', '5', '15', '30'] if ano == 2022 else None)

    def test_liga_o_modo_arte(self):
        f = self.falsa(2021)
        with ligada(f).arte() as a:
            a.ligar()
        self.assertEqual(f.arte, 'on')

    def test_so_fala_com_a_rede_local(self):
        for ip in ('8.8.8.8', 'exemplo.com', '', '::1'):
            with self.assertRaises(samsung.ErroTV):
                samsung.TV(ip)


class Pacote(unittest.TestCase):
    def test_publico_nao_leva_nada_pessoal(self):
        with tempfile.TemporaryDirectory() as d, mock.patch.object(montar, 'RAIZ', d):
            for p in ('app', 'fotos'):
                os.mkdir(os.path.join(d, p))
            for p, t in (('app/index.html', 'x'), ('app/config.js', 'x'), ('fotos/Férias 1.jpg', 'x'), ('config.json', '{"frase": "oi"}')):
                with open(os.path.join(d, p), 'w') as f:
                    f.write(t)
            meu, publico = os.path.join(d, 'a.wgt'), os.path.join(d, 'b.wgt')
            montar.montar(True, meu)
            montar.montar(False, publico)
            with zipfile.ZipFile(meu) as z:
                self.assertIn('fotos/01.jpg', z.namelist())
                self.assertIn(b'"oi"', z.read('config.js'))
            with zipfile.ZipFile(publico) as z:
                self.assertEqual(sorted(z.namelist()), ['config.js', 'index.html'])
                self.assertNotIn(b'oi', z.read('config.js'))


class Servidor(unittest.TestCase):
    def setUp(self):
        self.s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), moldura.Pedidos)
        self.porta = self.s.server_address[1]
        threading.Thread(target=self.s.serve_forever, daemon=True).start()
        self.addCleanup(self.s.server_close)
        self.addCleanup(self.s.shutdown)

    def post(self, acao='situacao', **cab):
        c = http.client.HTTPConnection('127.0.0.1', self.porta, timeout=5)
        c.request('POST', '/api/' + acao, b'{}', cab)
        r = c.getresponse()
        return r.status, json.loads(r.read())

    def test_so_a_propria_pagina_manda(self):
        self.assertEqual(self.post(**{'X-Moldura': '1'})[0], 200)
        self.assertEqual(self.post()[0], 403)
        self.assertEqual(self.post(**{'X-Moldura': '1', 'Origin': 'https://site.exemplo'})[0], 403)
        self.assertEqual(self.post(**{'X-Moldura': '1', 'Host': 'site.exemplo'})[0], 403)

    def test_o_token_nao_sai_do_servidor(self):
        with mock.patch.object(moldura, 'ler_tv', lambda: {'ip': '192.168.0.2', 'token': 'segredo'}):
            self.assertNotIn('segredo', json.dumps(self.post(**{'X-Moldura': '1'})[1]))

    def test_so_abre_os_arquivos_do_estudio(self):
        for caminho, espera in (('/', 200), ('/arte/media/venus.jpg', 200), ('/arte/../config.js', 404), ('/foto/0123456789abcdef.jpg', 404), ('/original/nada.jpg', 502)):
            c = http.client.HTTPConnection('127.0.0.1', self.porta, timeout=5)
            c.request('GET', caminho)
            self.assertEqual(c.getresponse().status, espera, caminho)
            c.close()


def foto(marca):
    partes = [b'\xff\xd8\xff' + marca + q for q in (b'4k', b'tv', b'media')]
    return struct.pack('>3I', *map(len, partes)) + b''.join(partes)


class Fotos(unittest.TestCase):
    def setUp(self):
        d = tempfile.TemporaryDirectory()
        self.addCleanup(d.cleanup)
        p = mock.patch.object(moldura, 'FOTOS', d.name)
        p.start()
        self.addCleanup(p.stop)
        self.pasta = d.name

    def envio(self, **k):
        e = envio.Envio(self.pasta, moldura.listar_fotos(), porta=0, **k)
        self.addCleanup(e.fechar)
        return e

    def pegar(self, e, caminho):
        c = http.client.HTTPConnection('127.0.0.1', e.porta, timeout=5)
        try:
            c.request('GET', caminho)
            r = c.getresponse()
            return r.status, r.read()
        finally:
            c.close()

    def test_guardar_listar_e_apagar(self):
        a, b = moldura.guardar_foto(foto(b'a')), moldura.guardar_foto(foto(b'b'))
        self.assertEqual(sorted(moldura.listar_fotos()), sorted([a, b]))
        moldura.apagar_foto(a)
        self.assertEqual(moldura.listar_fotos(), [b])
        for ruim in (b'', foto(b'a')[:-1], struct.pack('>3I', 1, 1, 1) + b'abc'):
            with self.assertRaises(samsung.ErroTV):
                moldura.guardar_foto(ruim)
        with self.assertRaises(samsung.ErroTV):
            moldura.apagar_foto('../../x')

    def test_a_tv_busca_com_o_codigo(self):
        a = moldura.guardar_foto(foto(b'a'))
        e = self.envio()
        self.assertEqual(self.pegar(e, '/ola'), (200, b'moldura'))
        self.assertEqual(json.loads(self.pegar(e, '/%s/lista' % e.codigo)[1]), [a])
        self.assertEqual(self.pegar(e, '/%s/tv/%s' % (e.codigo, a)), (200, b'\xff\xd8\xffatv'))
        self.assertEqual(self.pegar(e, '/%s/media/%s' % (e.codigo, a))[0], 200)
        self.assertEqual(e.levadas, {a})
        self.assertEqual(self.pegar(e, '/%s/tv/%s' % (e.codigo, '0' * 16))[0], 404)
        self.assertEqual(self.pegar(e, '/%s/tv/../%s' % (e.codigo, a))[0], 404)

    def test_a_chave_vai_so_com_o_codigo(self):
        e = self.envio(chave='c' * 32)
        self.assertEqual(self.pegar(e, '/%s/chave' % e.codigo), (200, b'c' * 32))
        self.assertEqual(self.pegar(e, '/%06d/chave' % ((int(e.codigo) + 1) % 10 ** 6)), (403, b''))

    def test_chave_torta_nem_sai_do_computador(self):
        with mock.patch('urllib.request.urlopen', side_effect=AssertionError('não devia pedir')):
            with self.assertRaises(samsung.ErroTV):
                moldura.guardar_chave('abc')

    def test_codigos_errados_fecham_a_janela(self):
        moldura.guardar_foto(foto(b'a'))
        e = self.envio()
        errado = '%06d' % ((int(e.codigo) + 1) % 10 ** 6)
        for _ in range(envio.TENTATIVAS):
            self.assertEqual(self.pegar(e, '/%s/lista' % errado)[0], 403)
        self.assertFalse(e.aberto)
        try:
            self.assertEqual(self.pegar(e, '/%s/lista' % e.codigo)[0], 403)
        except OSError:
            pass   # já fechou a porta

    def test_a_janela_fecha_sozinha(self):
        e = self.envio(duracao=.1)
        time.sleep(.4)
        self.assertFalse(e.aberto)


if __name__ == '__main__':
    unittest.main()
