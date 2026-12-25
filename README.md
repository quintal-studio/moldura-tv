# Moldura

Uma tela inicial limpa, sem anúncios, e telas de bloqueio personalizadas para a **Samsung The Frame**, sem perder o Modo Arte, os jogos nem o sensor de movimento.

![Tela inicial do Moldura](docs/inicio.jpg)

**[Manual de instalação](docs/INSTALACAO.md)** · [Como funciona](#como-funciona) · [Limites](#limites) · [English](#in-english)

## O que ele faz

- **Filmes e séries**: o que está em alta nos seus streamings, já na abertura, e um botão que abre o app certo. Funciona sem cadastro; com uma [chave gratuita do TMDB](docs/INSTALACAO.md#filmes-e-séries-completos), fica completo e em português.
- **Tela inicial**: visual claro ou escuro e uma dock com os sete apps que você mais usa.
- **Galeria**: 44 obras de arte em domínio público, de Van Gogh, Monet e Hokusai a Almeida Júnior, Victor Meirelles e Batista da Costa.
- **Suas fotos**: escolha no computador, digite um código na TV e elas ficam guardadas nela.
- **Tela de bloqueio**: qualquer obra ou foto, com hora, data, clima e uma frase sua.
- **Modo Arte**: o Estúdio, no computador, manda a obra ou a foto em alta para o Modo Arte da TV.
- **Sensor de movimento**: a tela aparece quando alguém entra e apaga quando não há movimento. O tempo e a sensibilidade se ajustam no Estúdio.
- **Jogos**: Gaming Hub e consoles HDMI na tela inicial. O Moldura troca a entrada e sai da frente, então o Modo Jogo e a Barra de Jogos continuam sendo os da TV.

| Tela de bloqueio | Estúdio |
|---|---|
| ![Tela de bloqueio](docs/bloqueio.jpg) | ![Estúdio](docs/estudio.jpg) |

## Como funciona

São duas partes, e cada uma funciona sem a outra:

| Parte | Onde roda | Para quê |
|---|---|---|
| **App** (`app/`) | na TV | tela inicial, tela de bloqueio com relógio, jogos e entradas |
| **Estúdio** (`moldura.py`) | no computador | criar telas, enviar ao Modo Arte, ajustar o sensor |

A Samsung não dá aos apps acesso ao sensor de movimento. Quem o usa é o Modo Arte. Por isso o Moldura leva a sua tela até o Modo Arte, e o sensor funciona com ela.

## Experimente sem TV

Só precisa de Python 3.8 ou mais novo.

```bash
python3 testes/tv_demo.py
```

Abre o Estúdio ligado a uma TV simulada. Para ver a tela inicial no navegador (setas, Enter e Esc fazem o papel do controle):

```bash
python3 -m http.server 8770 --bind 127.0.0.1 --directory app
```

Depois abra `http://localhost:8770`.

## Limites

- **O Tizen continua lá.** A Samsung só aceita sistemas assinados por ela. O Moldura é instalado por cima, pelo modo desenvolvedor oficial, e pode ser removido como qualquer app.
- **O botão Home abre a tela da Samsung.** Nenhum app pode tomar esse botão. Ao sair de um app ou jogo aberto pelo Moldura, ele tenta voltar sozinho para a frente, e a tela da Samsung aparece por um instante. O método vem do Free My TV, foi medido em outros modelos e ainda não foi confirmado na LS03B, nem ao sair de um console HDMI. Dentro do Moldura, Home abre a tela da Samsung.
- **O botão de um filme ou série abre o app, não o título.** Sem a chave do TMDB, os filmes são os da loja da Apple, para alugar ou comprar, e o TVmaze não garante que a série esteja no catálogo do seu país.
- **No Modo Arte a imagem é fixa**, sem relógio. A hora ao vivo aparece na tela de bloqueio do app, que não reage ao sensor.
- **O Modo Arte é controlado por um protocolo que a Samsung não documenta.** Uma atualização da TV pode mudá-lo. A Samsung já o retirou dos modelos de 2022 e depois devolveu.
- **Testado até agora** em navegador e contra uma TV simulada (`testes/tv_falsa.py`), ainda não numa The Frame de verdade. Se você instalar, conte numa issue o modelo, a versão do Tizen e o que funcionou.

## Privacidade

O app consulta o [Open-Meteo](https://open-meteo.com), com a cidade que você escrever, para o clima. Para os filmes e séries, consulta o [TVmaze](https://www.tvmaze.com) e a lista pública da Apple ou, com a sua chave, o [TMDB](https://www.themoviedb.org): eles recebem o país, o idioma e, como todo site, o endereço de internet da casa. Nada do que você abre ou assiste é enviado. O Estúdio fala com a sua TV, pela rede local, e com o site do museu quando você manda uma obra ao Modo Arte. As suas fotos vão do computador direto para a TV, sem passar pela internet: a janela de envio dura 10 minutos, pede um código e só atende a rede local, mas não é criptografada. A permissão da TV fica em `dados/tv.json`, no seu computador. Esse arquivo, `fotos/` e `config.json` não entram no Git.

## Desenvolvimento

```bash
python3 -m unittest discover testes
```

```bash
node testes/test_volta.js
```

```bash
node testes/test_titulos.js
```

O app é JavaScript ES5 sem bibliotecas, porque os modelos antigos usam um Chromium de 2015. As obras ficam em `app/obras.js`: para somar uma, ponha a imagem em `app/arte/` (1920x1080) e em `app/arte/media/` (1040x585), com uma linha na lista.

## Créditos

Inspirado no [Free My TV](https://github.com/simbasjungles/free-my-tv) (MIT), de onde vêm o instalador por SDB e muito do que se sabe sobre cada modelo. O protocolo do Modo Arte foi mapeado pela comunidade em [samsung-tv-ws-api](https://github.com/xchwarze/samsung-tv-ws-api) e no [fork de Nick Waterton](https://github.com/NickWaterton/samsung-tv-ws-api). Veja [LICENCAS-DE-TERCEIROS.md](LICENCAS-DE-TERCEIROS.md).

Projeto independente, sem ligação com a Samsung, a Apple ou os serviços citados. Os nomes e logos são dos seus donos e só identificam cada app.

## In English

Moldura is an ad-free home screen for Samsung The Frame, with a gallery of 44 public-domain paintings, your own photos and custom lock screens. It installs through Samsung's Developer Mode and leaves Tizen, Art Mode and Game Mode in place. A small Python app on your computer makes 4K lock screens, sends them to Art Mode and sets the motion sensor's timer and sensitivity, so your own screen appears when someone walks in. The TV app is in Portuguese and English; the Studio and the [install guide](docs/INSTALACAO.md) are in Portuguese for now. It has been tested in a browser and against a simulated TV, not yet on a real Frame.

## Licença

[MIT](LICENSE)
