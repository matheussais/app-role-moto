# Vídeo de apresentação do Rotta

Vídeo vertical para o Instagram (1080 x 1920, 30 fps), feito em [Remotion](https://www.remotion.dev) só com telas do próprio app e animações. Não usa foto, vídeo nem imagem de fora.

Fica separado do app: tem o próprio `package.json` e não muda nada em `src/`. Ele só lê duas coisas do app, sem alterar: as cores da marca (`src/constants/brand.ts`) e a rota real de São José dos Campos até Campos do Jordão (`src/lib/sample-route.ts`).

## Comandos

```bash
cd rotta-video
npm install          # primeira vez
npm run dev          # abre o preview (Remotion Studio) no navegador
npm run render       # gera os 4 vídeos em out/
```

Para gerar um vídeo só:

```bash
npm run render:principal   # out/rotta-60s.mp4
npm run render:corte1      # out/rotta-15s-ninguem-fica-pra-tras.mp4
npm run render:corte2      # out/rotta-15s-do-whatsapp-a-estrada.mp4
npm run render:corte3      # out/rotta-15s-o-role-vira-post.mp4
npm run capa               # out/capa.png (quadro do logo, para capa do Reels)
```

Na primeira vez, o Remotion baixa sozinho um Chrome para gerar os quadros. Para usar um Chrome que já está instalado: `REMOTION_BROWSER=/caminho/do/chrome npm run render`.

## Composições

| Composição | Duração | Cenas |
| --- | --- | --- |
| `Rotta60` | 60 s (1800 quadros) | 1 a 11 |
| `Corte1NinguemFica` | 15 s (450 quadros) | 5, 6 e 11 |
| `Corte2WhatsappEstrada` | 15 s | 1, 2, 3 e 11 |
| `Corte3RoleViraPost` | 15 s | 9 e 11 |
| `Cena01` a `Cena11` | cada cena sozinha | para ajustar no preview |

A duração de cada cena em cada vídeo fica em `src/video.tsx`. As cenas se ajustam ao tempo que recebem, então dá para mudar os segundos ali sem mexer na animação.

## Onde mexer

- `src/scenes/`: uma cena por arquivo, na ordem do roteiro.
- `src/data.ts`: pilotos, grupo e números do rolê (92 km, 2h05, média 52 km/h, máxima 84 km/h).
- `src/components/`: celular, mapa da rota, logo, ícones e peças de interface.
- `src/theme.ts`: cores, fontes e a área segura do Instagram (o texto fica fora das faixas que o Reels cobre).

## Áudio

O vídeo tem narração e trilha de fundo, os dois gerados por código, sem nada licenciado:

- **Narração**: voz sintética `faber` do [Piper](https://github.com/OHF-Voice/piper1-gpl), em português do Brasil e com licença CC0. A fala do rádio do comboio usa a voz `jeff` com efeito de rádio. O texto de cada cena fica em `scripts/narracao.json`.
- **Trilha**: composta em Python (Mi menor, 104 batidas por minuto). Ela fica mais calma na cena da queda, abaixa sozinha enquanto alguém fala e fecha com uma pancada no logo.

Os arquivos prontos ficam em `public/audio/`. Para trocar o texto ou a voz e gerar de novo:

```bash
pip install piper-tts numpy
# baixe pt_BR-faber-medium e pt_BR-jeff-medium (.onnx e .onnx.json) de
# https://huggingface.co/rhasspy/piper-voices/tree/main/pt/pt_BR para scripts/vozes/
python scripts/gerar-audio.py
```

Para usar uma voz gravada por uma pessoa, salve um arquivo por cena com o mesmo nome (`public/audio/cena-01.wav` até `cena-11.wav`, mais `radio.wav`) e ajuste as durações em `public/audio/duracoes.json`.
