"""Gera todo o áudio do comercial do Rotta: locução, trilha e efeitos sonoros.
Nada aqui é licenciado de terceiros: a voz é o Kokoro (modelo Apache 2.0) e a trilha e
os efeitos são sintetizados por código.

Uso (dentro de rotta-video/):
    pip install kokoro-onnx numpy
    # modelos (uma vez só), em scripts/vozes/:
    #   https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
    #   https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
    python scripts/gerar-audio.py              # tudo
    python scripts/gerar-audio.py --sem-voz    # só trilha e efeitos

Textos da locução: scripts/narracao.json ("Róta" com acento, para a voz falar certo).
Saída: public/audio/ (locução, trilhas e duracoes.json) e public/audio/sfx/.
"""
import json
import os
import sys
import wave

import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.join(AQUI, '..', 'public', 'audio')
SR = 44100
LOCUTOR = 'pm_alex'  # vozes brasileiras do Kokoro: pm_alex, pm_santa, pf_dora
VOZ_RADIO = 'pm_santa'  # quem fala no rádio do comboio
VELOCIDADE = 1.15  # mais rápido = mais energia de comercial
rng = np.random.default_rng(11)


# ------------------------------------------------------------------ utilidades
def salvar(caminho, x):
    x = np.clip(x, -1, 1)
    with wave.open(caminho, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


def reamostrar(x, sr):
    if sr == SR:
        return x
    t = np.arange(int(len(x) * SR / sr)) * sr / SR
    return np.interp(t, np.arange(len(x)), x)


def filtro(x, lo=0, hi=SR / 2):
    f = np.fft.rfft(x)
    fr = np.fft.rfftfreq(len(x), 1 / SR)
    f[(fr < lo) | (fr > hi)] = 0
    return np.fft.irfft(f, len(x))


def env(n, ataque, queda):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(ataque, 1e-4)) * np.exp(-t / queda)


def seg(s):
    return int(s * SR)


def norm(x, pico=0.9):
    return x / (np.abs(x).max() + 1e-9) * pico


def comprimir(x, limiar=0.3, razao=3.0):
    """Compressor simples: deixa a voz mais "na cara", como em comercial."""
    a = np.abs(x)
    nivel = np.convolve(a, np.ones(441) / 441, 'same')
    ganho = np.where(nivel > limiar, (limiar + (nivel - limiar) / razao) / (nivel + 1e-9), 1.0)
    return x * ganho


# ------------------------------------------------------------------ locução
def locucao():
    from kokoro_onnx import Kokoro

    vozes = os.path.join(AQUI, 'vozes')
    k = Kokoro(os.path.join(vozes, 'kokoro-v1.0.onnx'), os.path.join(vozes, 'voices-v1.0.bin'))
    linhas = json.load(open(os.path.join(AQUI, 'narracao.json'), encoding='utf-8'))
    duracoes = {}
    for chave, texto in linhas.items():
        radio = chave == 'radio'
        s, sr = k.create(texto, voice=VOZ_RADIO if radio else LOCUTOR, speed=1.25 if radio else VELOCIDADE, lang='pt-br')
        x = reamostrar(np.asarray(s, dtype=np.float64), sr)
        x = efeito_radio(x) if radio else comprimir(filtro(x, 70))
        x = norm(x, 0.95)
        salvar(os.path.join(SAIDA, f'{chave}.wav'), x)
        duracoes[chave] = round(len(x) / SR, 2)
        print(f'{chave:14s} {duracoes[chave]:.2f}s  {texto}')
    json.dump(duracoes, open(os.path.join(SAIDA, 'duracoes.json'), 'w'), indent=2)


def bip(f, d=0.08, v=0.35):
    return np.sin(2 * np.pi * f * np.arange(seg(d)) / SR) * v


def efeito_radio(x):
    y = np.tanh(filtro(x, 350, 3200) * 5) * 0.6 + filtro(rng.normal(0, 0.02, len(x)), 1000, 6000)
    p = np.zeros(seg(0.05))
    return np.concatenate([bip(1400), p, y, p, bip(900)])


# ------------------------------------------------------------------ trilha
BPM = 124
B = 60 / BPM  # uma batida
NOTA = lambda m: 440 * 2 ** ((m - 69) / 12)
# Mi menor, Dó, Sol, Ré
ACORDES = [[64, 67, 71], [60, 64, 67], [67, 71, 74], [62, 66, 69]]
BAIXOS = [40, 36, 43, 38]


def serra(f, d, h=8):
    t = np.arange(seg(d)) / SR
    return sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, h + 1))


def bumbo():
    t = np.arange(seg(0.35)) / SR
    return np.sin(2 * np.pi * (48 + 110 * np.exp(-t * 35)) * t) * np.exp(-t * 8) + np.sin(2 * np.pi * 3000 * t) * np.exp(-t * 400) * 0.2


def palma():
    n = seg(0.18)
    return filtro(rng.normal(0, 1, n), 800, 9000) * env(n, 0.001, 0.05) * 0.9


def chimbal(aberto=False):
    n = seg(0.18 if aberto else 0.05)
    return filtro(rng.normal(0, 1, n), 7000) * env(n, 0.001, 0.06 if aberto else 0.012)


def somar(dst, x, t, v=1.0):
    s = seg(t)
    if s >= len(dst):
        return
    x = x[: len(dst) - s]
    dst[s:s + len(x)] += x * v


def subida(d):
    """Riser: ruído que sobe de tom e de volume."""
    n = seg(d)
    r = rng.normal(0, 1, n) * np.linspace(0, 1, n) ** 2
    partes = np.array_split(r, 8)
    return np.concatenate([filtro(p, 800 + i * 900, 3000 + i * 1500) for i, p in enumerate(partes)])


def impacto():
    t = np.arange(seg(2.2)) / SR
    boom = np.sin(2 * np.pi * (35 + 90 * np.exp(-t * 18)) * t) * np.exp(-t * 2.2)
    crash = filtro(rng.normal(0, 1, len(t)), 3000) * np.exp(-t * 3) * 0.25
    return boom + crash


def trilha(dur, drop, quebras=(), final=None):
    """`drop` = segundo em que a batida entra; `quebras` = trechos sem bateria; `final` = pancada do logo."""
    n = seg(dur)
    fim = final if final is not None else dur
    bat, bx, acc, arp, fx = (np.zeros(n) for _ in range(5))
    pump = np.ones(n)  # "sidechain": abaixa o resto a cada bumbo
    em_quebra = lambda t: any(a <= t < b for a, b in quebras)
    # gancho: só pad filtrado + subida até o drop
    t, i = 0.0, 0
    while t < fim:
        ac, bz = ACORDES[i % 4], BAIXOS[i % 4]
        d = min(4 * B, fim - t)
        pad = sum(serra(NOTA(m), d, 4) + serra(NOTA(m) * 1.006, d, 4) for m in ac)
        e = np.minimum(1, np.arange(len(pad)) / seg(0.05)) * np.minimum(1, (len(pad) - np.arange(len(pad))) / seg(0.05))
        somar(acc, pad * e, t, 0.035 if (t < drop or em_quebra(t)) else 0.05)
        for b in range(int(round(d / (B / 2)))):
            tb = t + b * B / 2
            if tb < drop or em_quebra(tb):
                continue
            if b % 2 == 1:  # baixo no contratempo
                somar(bx, serra(NOTA(bz), B / 2, 6) * env(seg(B / 2), 0.004, 0.12), tb, 0.3)
            # estocadas de acorde no ritmo
            if b in (0, 3, 6):
                somar(acc, sum(serra(NOTA(m), 0.2, 10) for m in ac) * env(seg(0.2), 0.002, 0.08), tb, 0.07)
        for b in range(int(round(d / (B / 4)))):
            tb = t + b * B / 4
            if tb < drop or em_quebra(tb):
                continue
            m = ac[[0, 1, 2, 1][b % 4]] + 12
            somar(arp, np.sin(2 * np.pi * NOTA(m) * np.arange(seg(0.15)) / SR) * env(seg(0.15), 0.002, 0.05), tb, 0.06)
        t += 4 * B
        i += 1
    # bateria
    t, b = drop, 0
    while t < fim - 0.01:
        if em_quebra(t):
            tt = np.arange(seg(0.25)) / SR
            somar(bat, np.sin(2 * np.pi * 55 * tt) * np.exp(-tt * 14), t, 0.45)  # batimento
        else:
            somar(bat, bumbo(), t, 0.8)
            s = seg(t)
            pump[s:s + seg(0.18)] = np.minimum(pump[s:s + seg(0.18)], np.linspace(0.35, 1, len(pump[s:s + seg(0.18)])))
            if b % 2 == 1:
                somar(bat, palma(), t, 0.35)
            somar(bat, chimbal(aberto=True), t + B / 2, 0.08)
            somar(bat, chimbal(), t + B / 4, 0.04)
            somar(bat, chimbal(), t + 3 * B / 4, 0.04)
        t += B
        b += 1
    # subidas antes do drop, depois de cada quebra e antes do logo
    for alvo in [drop] + [b for _, b in quebras] + ([final] if final else []):
        d = min(1.5, alvo)
        somar(fx, subida(d), alvo - d, 0.18)
    for alvo in [drop] + [b for _, b in quebras]:
        somar(fx, impacto(), alvo, 0.5)
    mix = (bx + acc + arp) * pump + bat + fx
    if final is not None:
        s = seg(final)
        mix[s:] = 0
        resto = (n - s) / SR
        tt = np.arange(n - s) / SR
        acorde = sum(serra(NOTA(m), resto, 8) + serra(NOTA(m) * 1.005, resto, 8) for m in ACORDES[0] + [52, 40]) * np.exp(-tt * 0.8)
        somar(mix, impacto(), final, 0.9)
        somar(mix, acorde, final, 0.05)
    mix *= np.minimum(1, (n - np.arange(n)) / seg(0.3))
    return norm(np.tanh(norm(mix) * 1.4), 0.9)


def trilhas():
    # Tempos de src/video.tsx: gancho de 3 s no principal (2 s nos cortes), quebra na cena da queda,
    # e o logo nos últimos 5 s (3 s nos cortes).
    salvar(os.path.join(SAIDA, 'trilha-60s.wav'), trilha(60, drop=3, quebras=[(37, 43)], final=55))
    salvar(os.path.join(SAIDA, 'trilha-15s.wav'), trilha(15, drop=2, final=12))
    print('trilhas prontas')


# ------------------------------------------------------------------ efeitos
def efeitos():
    d = os.path.join(SAIDA, 'sfx')
    os.makedirs(d, exist_ok=True)
    n = seg(0.45)
    w = rng.normal(0, 1, n) * np.sin(np.linspace(0, np.pi, n)) ** 2
    partes = np.array_split(w, 10)
    whoosh = np.concatenate([filtro(p, 300 + 500 * i, 1500 + 900 * i) for i, p in enumerate(partes)])
    salvar(f'{d}/whoosh.wav', norm(whoosh, 0.8))
    salvar(f'{d}/impacto.wav', norm(impacto()[: seg(1.2)], 0.95))
    t = np.arange(seg(0.12)) / SR
    salvar(f'{d}/pop.wav', norm(np.sin(2 * np.pi * (500 + 900 * t / t[-1]) * t) * np.exp(-t * 35), 0.7))
    salvar(f'{d}/clique.wav', norm(filtro(rng.normal(0, 1, seg(0.03)), 2000) * env(seg(0.03), 0.0005, 0.006), 0.5))
    ding = np.concatenate([bip(1318, 0.12, 1) * env(seg(0.12), 0.002, 0.08), bip(1760, 0.35, 1) * env(seg(0.35), 0.002, 0.15)])
    salvar(f'{d}/ding.wav', norm(ding, 0.7))
    alerta = np.concatenate([np.concatenate([bip(988, 0.12, 1), np.zeros(seg(0.06))]) for _ in range(3)] + [np.zeros(seg(0.2))])
    salvar(f'{d}/alerta.wav', norm(np.tile(alerta, 2), 0.6))
    sucesso = np.concatenate([bip(f, 0.11, 1) * env(seg(0.11), 0.002, 0.12) for f in (784, 988, 1175, 1568)])
    salvar(f'{d}/sucesso.wav', norm(sucesso, 0.7))
    clk = filtro(rng.normal(0, 1, seg(0.04)), 1500) * env(seg(0.04), 0.0005, 0.01)
    salvar(f'{d}/foto.wav', norm(np.concatenate([clk, np.zeros(seg(0.07)), clk * 0.7]), 0.7))
    print('efeitos prontos')


if __name__ == '__main__':
    os.makedirs(SAIDA, exist_ok=True)
    for f in os.listdir(SAIDA):  # limpa a locução antiga
        if f.endswith('.wav') and (f.startswith('cena-') or f.startswith('gancho-') or f == 'radio.wav'):
            os.remove(os.path.join(SAIDA, f))
    if '--sem-voz' not in sys.argv:
        locucao()
    trilhas()
    efeitos()
