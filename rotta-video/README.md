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
| `Rotta60` | 60 s (1800 quadros) | gancho, 1 a 11 |
| `Corte1NinguemFica` | 15 s (450 quadros) | gancho, 5, 6 e 11 |
| `Corte2WhatsappEstrada` | 15 s | gancho, 1, 2, 3 e 11 |
| `Corte3RoleViraPost` | 15 s | gancho, 9 e 11 |
| `Cena00` a `Cena11` | cada cena sozinha | para ajustar no preview |

A duração de cada cena em cada vídeo fica em `src/video.tsx`. As cenas se ajustam ao tempo que recebem, então dá para mudar os segundos ali sem mexer na animação.

## Onde mexer

- `src/scenes/`: uma cena por arquivo, na ordem do roteiro.
- `src/data.ts`: pilotos, grupo e números do rolê (92 km, 2h05, média 52 km/h, máxima 84 km/h).
- `src/components/`: celular, mapa da rota, logo, ícones e peças de interface.
- `src/theme.ts`: cores, fontes e a área segura do Instagram (o texto fica fora das faixas que o Reels cobre).

## Áudio

Comercial com narração animada, trilha e efeitos, tudo gerado por código, sem nada licenciado:

- **Narração**: voz `pm_alex` (masculina, sotaque brasileiro) do [Kokoro](https://github.com/thewh1teagle/kokoro-onnx), licença Apache 2.0. O rádio do comboio usa a voz `pm_santa` com efeito de rádio. O texto fica em `scripts/narracao.json`; o nome é escrito "Róta" para a voz pronunciar certo. Outras vozes para testar: `pm_santa` e `pf_dora` (feminina), em `LOCUTOR` no script.
- **Gancho**: cada vídeo abre com uma pergunta em letras grandes (`gancho-1` a `gancho-3`) para prender quem está rolando o feed.
- **Trilha**: eletrônica a 124 batidas por minuto, com drop aos 3 s, respiro na cena da queda e final no logo. Abaixa sozinha enquanto a voz fala.
- **Efeitos**: whoosh nas transições, pop nas mensagens, clique nos toques, alerta, sucesso, notificação e câmera (`public/audio/sfx/`).

Para trocar o texto ou a voz e gerar de novo:

```bash
pip install kokoro-onnx numpy
# baixe kokoro-v1.0.onnx e voices-v1.0.bin de
# https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0 para scripts/vozes/
python scripts/gerar-audio.py
```

Para usar uma voz gravada por uma pessoa, salve um arquivo por fala com o mesmo nome (`public/audio/gancho-1.wav`, `cena-01.wav` até `cena-11.wav`, as versões `-curta`, mais `radio.wav`) e ajuste as durações em `public/audio/duracoes.json`.
