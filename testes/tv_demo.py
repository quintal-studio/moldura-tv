"""Abre o Estúdio ligado a uma TV de mentira, para ver tudo funcionar sem TV: python3 testes/tv_demo.py"""
import os
import sys
import tempfile

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [RAIZ, os.path.join(RAIZ, 'testes')]
import moldura  # noqa: E402
import samsung  # noqa: E402
from tv_falsa import TVFalsa  # noqa: E402

falsa, estado = TVFalsa(), {}


class Demo(samsung.TV):
    def __init__(self, ip, token=''):
        super().__init__('127.0.0.1', token)
        self.portas, self.tls = (falsa.porta, falsa.porta), False

    def info(self):
        return {'ip': self.ip, 'nome': 'The Frame de teste', 'modelo': 'LS03B', 'frame': True, 'sistema': 'Tizen'}


samsung.TV = Demo
samsung.procurar = lambda: [Demo('').info()]
moldura.FOTOS = tempfile.mkdtemp()
moldura.CONFIG = os.path.join(moldura.FOTOS, 'config.json')
moldura.ler_tv, moldura.guardar_tv = lambda: estado, estado.update   # nada vai para dados/
moldura.estudio('--sem-navegador' not in sys.argv)
