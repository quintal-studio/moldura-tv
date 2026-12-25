# Manual de instalação

Serve para a The Frame de 2017 em diante. Os passos foram escritos para a **LS03B (2022)**, como a QN50LS03B; onde outro ano muda, está avisado.

Você escolhe até onde ir:

- **[Parte 1](#parte-1-suas-telas-no-modo-arte-com-sensor)**: suas telas no Modo Arte, com o sensor de movimento. Nada é instalado na TV.
- **[Parte 2](#parte-2-a-tela-inicial-na-tv)**: a tela inicial na TV.

## Antes de começar

- A TV e o computador precisam estar na mesma rede.
- O computador precisa de Python 3.8 ou mais novo. Confira com:

```bash
python3 --version
```

- Baixe o projeto (botão **Code** > **Download ZIP**), descompacte e abra um terminal dentro da pasta. No Windows, troque `python3` por `py` em todos os comandos.
- Atualize a TV em **Configurações > Suporte > Atualização de Software**. Nos modelos de 2022, o controle do Modo Arte só voltou no firmware 1622.

## Parte 1: suas telas no Modo Arte, com sensor

1. Ligue a TV e deixe num app ou canal, **fora** do Modo Arte.
2. Abra o Estúdio:

   ```bash
   python3 moldura.py
   ```

3. Em **TV**, clique em **Procurar**. Se nada aparecer, digite o IP que está na TV em **Configurações > Conexão > Rede > Status da Rede > Configurações de IP**.
4. Clique em **Conectar** e, na TV, escolha **Permitir**.
5. Escolha uma obra ou uma foto sua (**Adicionar fotos**), e uma frase se quiser. Clique em **Enviar para o Modo Arte**.
6. Em **Sensor de movimento**, clique em **Ler os ajustes da TV**, escolha o tempo e a sensibilidade e clique em **Aplicar na TV**.
7. Clique em **Ligar o Modo Arte**, ou aperte rapidamente o botão liga/desliga do controle.

**Teste do sensor:** escolha o menor tempo, saia do ambiente e espere a tela apagar. Ao voltar, a sua tela deve acender. Se a TV desligar de vez em vez de apagar, veja a opção de modo noturno nas configurações do Modo Arte.

## Parte 2: a tela inicial na TV

### 1. Ligue o modo desenvolvedor

1. Na TV, abra **Apps** e digite `1 2 3 4 5` no controle. Em controles sem números, use o teclado numérico da tela ou o do app SmartThings.
2. Ligue o **Developer mode** e, em **Host PC IP**, escreva o IP **do computador**.
3. Desligue a TV da tomada por alguns segundos e ligue de novo.

### 2. Monte o pacote

As obras já vão dentro. As suas fotos podem ser enviadas depois, sem reinstalar nada ([como](#suas-fotos-na-tv)). Rode:

```bash
python3 moldura.py montar
```

O pacote fica em `saida/Moldura.wgt`. Você também pode pular este passo e usar o `Moldura.wgt` da página de **Releases** deste repositório, quando houver um.

### 3. Assine e instale

A TV só aceita pacotes assinados. O caminho depende da versão do Tizen, que aparece em **Configurações > Suporte > Sobre esta TV**. A LS03B saiu de fábrica com o Tizen 6.5, e as atualizações podem ter levado a sua para o 7 ou mais novo.

**Tizen 7 ou mais novo: TizenBrew Installer**

1. Baixe o [TizenBrew Installer Desktop](https://github.com/reisxd/TizenBrewInstaller/releases/latest), um programa da comunidade, e conecte à TV pelo IP dela.
2. Escolha instalar um arquivo do computador e selecione `saida/Moldura.wgt`.
3. Na primeira vez ele pede para você entrar na sua conta Samsung, para criar o certificado da sua TV. A senha é digitada na página da Samsung.

**Tizen 6.5 ou mais antigo: Tizen Studio**

1. Instale o [Tizen Studio](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html) e, no **Certificate Manager**, crie um perfil do tipo **Tizen** chamado `moldura`.
2. Assine o pacote. O comando `tizen` fica em `tizen-studio/tools/ide/bin`:

   ```bash
   tizen package -t wgt -s moldura -o saida/assinado -- saida/Moldura.wgt
   ```

3. Copie o arquivo assinado por cima de `saida/Moldura.wgt`.
4. Instale, com o IP da TV no lugar do exemplo:

   ```bash
   python3 moldura.py instalar 192.168.0.20
   ```

### 4. Faça a TV ligar no Moldura

1. Em **Configurações**, procure **Opções da tela inicial** e ligue **Executar automaticamente o último app**. O nome e o lugar mudam conforme o ano.
2. Abra o Moldura e desligue e ligue a TV para testar.
3. Na barra da Samsung, mova o Moldura para o primeiro lugar. Assim ele fica a um clique quando você apertar Home.

Alguns modelos de 2019 e 2020 não reabrem apps instalados em modo desenvolvedor. Neles, vale o passo 3.

## Usando

| No controle | O que acontece |
|---|---|
| Setas e OK | Andar e abrir |
| Voltar | Fecha a folha aberta; na tela inicial, sai do Moldura |
| Home, num app ou jogo aberto pelo Moldura | A tela da Samsung aparece por um instante e o Moldura volta. Ainda não confirmado na LS03B |
| Home, dentro do Moldura | Abre a tela da Samsung |
| Qualquer botão, na tela de bloqueio | Desbloqueia |
| Liga/desliga, toque rápido | Modo Arte |

- Para trocar a tela de bloqueio, abra uma obra ou foto e escolha **Usar na tela de bloqueio**.
- **Modo Arte**, **Bloquear** e **Ajustes** são os botões redondos no alto.
- Se a volta do botão Home atrapalhar, desligue **Botão Home volta para o Moldura** em **Ajustes**.
- Sem uso por 5 minutos, o Moldura mostra a tela de bloqueio. Dez minutos depois, pede o Modo Arte à TV. Se ela recusar, a proteção de tela da Samsung volta a valer. Os dois se mudam em **Ajustes**.
- Com um app ou um jogo aberto, o Moldura não faz nada: nunca bloqueia por cima.

## Suas fotos na TV

1. No computador, abra o Estúdio e, em **Minhas fotos**, clique em **Adicionar fotos**.
2. Clique em **Enviar para o app da TV**. Aparece um código de 6 números. Se o computador perguntar se o Python pode receber conexões da rede, permita.
3. Na TV, abra **Minhas fotos > Adicionar fotos > Código** e digite os números. O Moldura acha o computador sozinho; se não achar, digite em **Computador** o endereço que o Estúdio mostra.

As fotos ficam guardadas na TV. Para tirar uma, abra-a e escolha **Remover da TV**.

## Filmes e séries completos

O painel já funciona sem isto. Com a chave, ele mostra filmes e séries dos seus streamings, em português.

1. Crie uma conta gratuita no [TMDB](https://www.themoviedb.org/signup) e peça a chave em [Configurações > API](https://www.themoviedb.org/settings/api).
2. No Estúdio, em **Filmes e séries**, cole a **Chave da API** e clique em **Salvar**.
3. Clique em **Enviar para o app da TV** e, na TV, abra **Minhas fotos > Adicionar fotos > Código** e digite o código.

A chave fica no seu computador (`config.json`, fora do Git) e na TV.

## Problemas

| Sintoma | O que fazer |
|---|---|
| O aviso de permissão não aparece | **Configurações > Conexão > Gerenciador de Conexão de Dispositivo**: ligue as notificações de acesso e apague Moldura da lista, se estiver negado. |
| "A TV não respondeu ao pedido" | Saia do Modo Arte e feche outros programas ligados à TV, como o Home Assistant. Tente de novo em um minuto. |
| O Estúdio não lê o sensor | Mude-o nas configurações do Modo Arte. A sua tela funciona do mesmo jeito. |
| O botão Modo Arte do app mostra um aviso | A TV não deixa apps ligarem o Modo Arte. Use o botão liga/desliga do controle. |
| A instalação não conecta | Confira o **Host PC IP** e reinicie a TV pela tomada. O IP do computador pode ter mudado. |
| `install failed[118]` | Há uma cópia com outro certificado. Apague o Moldura na TV e instale de novo. |
| `download failed[116]` | Falta espaço. Apague apps que não usa e reinicie a TV. |

## Remover

Na TV: **Apps > Configurações > Moldura > Excluir**. Para apagar as telas enviadas: **Modo Arte > Minhas fotos**. Desligue também o Developer mode, se não for mais usar.
