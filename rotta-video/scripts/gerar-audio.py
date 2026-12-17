"""Gera o áudio do vídeo do Rotta: narração (Piper, voz livre CC0) e trilha de fundo
composta por código, sem nenhuma música licenciada.

Uso (dentro de rotta-video/):
    pip install piper-tts numpy
    # baixe as vozes pt_BR-faber-medium e pt_BR-jeff-medium (.onnx e .onnx.json) de
    # https://huggingface.co/rhasspy/piper-voices/tree/main/pt/pt_BR para scripts/vozes/
    python scripts/gerar-audio.py            # narração + trilha
    python scripts/gerar-audio.py --so-trilha

O texto de cada cena fica em scripts/narracao.json. Os arquivos saem em public/audio/.
"""
import json
import os
import sys
import wave

import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.join(AQUI, '..', 'public', 'audio')
VOZES = os.path.join(AQUI, 'vozes')
SR = 44100
NARRADOR = 'faber'  # troque por 'cadu' ou 'jeff' para outra voz
VOZ_RADIO = 'jeff'  # quem fala no rádio do comboio (o Matheus)


def salvar(nome, x, sr=SR):
    x = np.clip(x, -1, 1)
    with wave.open(os.path.join(SAIDA, nome), 'wb') as w:
        w.setnchannels(1 if x.ndim == 1 else 2)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((x * 32767).astype(np.int16).T.tobytes() if x.ndim == 1 else (x.T * 32767).astype(np.int16).tobytes())


def ler(caminho):
    with wave.open(caminho) as w:
        sr = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    return x, sr


def reamostrar(x, sr):
    if sr == SR:
        return x
    t = np.arange(int(len(x) * SR / sr)) * sr / SR
    return np.interp(t, np.arange(len(x)), x).astype(np.float32)


def passa_faixa(x, lo, hi):
    f = np.fft.rfft(x)
    freqs = np.fft.rfftfreq(len(x), 1 / SR)
    f[(freqs < lo) | (freqs > hi)] = 0
    return np.fft.irfft(f, len(x))


# ---------------------------------------------------------------- narração
def narracao():
    from piper import PiperVoice
    from piper.config import SynthesisConfig

    linhas = json.load(open(os.path.join(AQUI, 'narracao.json'), encoding='utf-8'))
    vozes = {}
    duracoes = {}
    for chave, texto in linhas.items():
        nome = VOZ_RADIO if chave == 'radio' else NARRADOR
        if nome not in vozes:
            vozes[nome] = PiperVoice.load(os.path.join(VOZES, f'pt_BR-{nome}-medium.onnx'))
        tmp = os.path.join(SAIDA, '_tmp.wav')
        with wave.open(tmp, 'wb') as w:
            vozes[nome].synthesize_wav(texto, w, syn_config=SynthesisConfig(length_scale=1.0))
        x, sr = ler(tmp)
        os.remove(tmp)
        x = reamostrar(x, sr)
        if chave == 'radio':
            x = radio(x)
        x = x / (np.abs(x).max() + 1e-9) * 0.89
        salvar(f'{chave}.wav', x)
        duracoes[chave] = round(len(x) / SR, 2)
        print(f'{chave}: {len(x) / SR:.2f}s')
    # O vídeo usa as durações para baixar a música enquanto a voz fala.
    json.dump(duracoes, open(os.path.join(SAIDA, 'duracoes.json'), 'w'), indent=2)


def radio(x):
    """Voz de rádio: faixa estreita, um pouco de distorção, chiado e os bipes de abrir e fechar."""
    y = passa_faixa(x, 350, 3200)
    y = np.tanh(y * 4) * 0.6
    rng = np.random.default_rng(7)
    y = y + passa_faixa(rng.normal(0, 0.02, len(y)), 1000, 6000)
    bip = lambda f: np.sin(2 * np.pi * f * np.arange(int(0.09 * SR)) / SR) * 0.35
    pausa = np.zeros(int(0.06 * SR))
    return np.concatenate([bip(1400), pausa, y, pausa, bip(900)])


# ---------------------------------------------------------------- trilha
NOTA = lambda n: 440 * 2 ** ((n - 69) / 12)
# Mi menor, Dó, Sol, Ré (notas MIDI)
ACORDES = [[52, 55, 59, 64], [48, 52, 55, 60], [55, 59, 62, 67], [50, 54, 57, 62]]
BPM = 104
BATIDA = 60 / BPM


def env(n, ataque, queda):
    t = np.arange(n) / SR
    return np.minimum(1, t / ataque) * np.exp(-t / queda)


def serra(freq, dur, harmonicos=7):
    t = np.arange(int(dur * SR)) / SR
    return sum(np.sin(2 * np.pi * freq * k * t) / k for k in range(1, harmonicos + 1))


def trilha(duracao, calmo=(), batida_desde=8.0, final=None):
    """Trilha em loop de 4 acordes. `calmo` = trechos [ini, fim] só com pad; `final` = segundo do logo."""
    n = int(duracao * SR)
    pad = np.zeros(n)
    baixo = np.zeros(n)
    pluck = np.zeros(n)
    bateria = np.zeros(n)
    rng = np.random.default_rng(3)
    compasso = 4 * BATIDA
    fim_musica = final if final is not None else duracao
    t0, i = 0.0, 0
    while t0 < fim_musica:
        acorde = ACORDES[i % 4]
        dur = min(2 * compasso, fim_musica - t0)
        a = int(t0 * SR)
        som = sum(serra(NOTA(m), dur, 5) * 0.5 + serra(NOTA(m) * 1.004, dur, 5) * 0.5 for m in acorde)
        e = np.minimum(1, np.arange(len(som)) / (0.4 * SR)) * np.minimum(1, (len(som) - np.arange(len(som))) / (0.3 * SR))
        pad[a:a + len(som)] += som * e * 0.05
        # baixo em colcheias e pluck em semicolcheias
        for b in range(int(dur / (BATIDA / 2))):
            tb = t0 + b * BATIDA / 2
            s = int(tb * SR)
            nota = serra(NOTA(acorde[0] - 12), BATIDA / 2, 4) * env(int(BATIDA / 2 * SR), 0.005, 0.12)
            baixo[s:s + len(nota)] += nota[: n - s] * 0.16
        for b in range(int(dur / (BATIDA / 4))):
            tb = t0 + b * BATIDA / 4
            s = int(tb * SR)
            m = acorde[[0, 2, 1, 3, 2, 1, 3, 2][b % 8]] + 12
            nota = np.sin(2 * np.pi * NOTA(m) * np.arange(int(0.25 * SR)) / SR) * env(int(0.25 * SR), 0.002, 0.07)
            pluck[s:s + len(nota)] += nota[: n - s] * 0.06
        t0 += 2 * compasso
        i += 1
    # bateria
    tb, b = batida_desde, 0
    while tb < fim_musica - 0.05:
        if not any(ini <= tb < fim for ini, fim in calmo):
            s = int(tb * SR)
            k = int(0.3 * SR)
            tt = np.arange(k) / SR
            bumbo = np.sin(2 * np.pi * (45 + 90 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 9)
            bateria[s:s + k] += bumbo[: n - s] * 0.55
            if b % 2 == 1:
                ruido = rng.normal(0, 1, int(0.15 * SR)) * env(int(0.15 * SR), 0.001, 0.05)
                bateria[s:s + len(ruido)] += passa_faixa(ruido, 900, 8000)[: n - s] * 0.22
            h = int((tb + BATIDA / 2) * SR)
            chimbal = np.diff(rng.normal(0, 1, int(0.05 * SR) + 1)) * env(int(0.05 * SR), 0.001, 0.012)
            bateria[h:h + len(chimbal)] += chimbal[: max(0, n - h)] * 0.05
        else:
            # só um batimento grave, como um coração
            s = int(tb * SR)
            k = int(0.25 * SR)
            tt = np.arange(k) / SR
            bateria[s:s + k] += (np.sin(2 * np.pi * 55 * tt) * np.exp(-tt * 14))[: n - s] * 0.35
        tb += BATIDA
        b += 1
    mix = pad + baixo + pluck + bateria
    for ini, fim in calmo:  # trecho calmo: sem pluck e com o pad mais baixo
        a, z = int(ini * SR), int(fim * SR)
        mix[a:z] = pad[a:z] * 0.6 + bateria[a:z]
    if final is not None:
        # subida de ruído antes do logo e uma pancada com o acorde final
        a = int((final - 1.0) * SR)
        sub = rng.normal(0, 1, int(1.0 * SR)) * np.linspace(0, 1, int(1.0 * SR)) ** 2
        mix[a:a + len(sub)] += passa_faixa(sub, 2000, 9000) * 0.15
        s = int(final * SR)
        resto = n - s
        tt = np.arange(resto) / SR
        pancada = np.sin(2 * np.pi * (40 + 80 * np.exp(-tt * 20)) * tt) * np.exp(-tt * 3) * 0.7
        acorde = sum(serra(NOTA(m), resto / SR, 6) for m in ACORDES[0] + [40]) * np.exp(-tt * 0.9) * 0.06
        mix[s:] = pancada + acorde
    mix *= np.minimum(1, np.arange(n) / (0.5 * SR))  # entra suave
    mix *= np.minimum(1, (n - np.arange(n)) / (0.4 * SR))  # sai suave
    return mix / (np.abs(mix).max() + 1e-9) * 0.85


def trilhas():
    # Os tempos seguem src/video.tsx: o logo entra aos 57 s no vídeo principal e aos 12 s nos cortes.
    salvar('trilha-60s.wav', trilha(60, calmo=[(38, 45)], batida_desde=8, final=57))
    salvar('trilha-15s.wav', trilha(15, batida_desde=1.0, final=12))
    print('trilhas: trilha-60s.wav e trilha-15s.wav')


if __name__ == '__main__':
    os.makedirs(SAIDA, exist_ok=True)
    if '--so-trilha' not in sys.argv:
        narracao()
    trilhas()
