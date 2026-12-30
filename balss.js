// Neironu balss pārlūkā (Piper). Runa tiek izveidota pašā datorā, parole neaiziet uz serveri.
// Pirmajā reizē tiek lejupielādēts balss modelis, pēc tam tas glabājas pārlūka kešatmiņā
const Balss = (() => {
    const HF = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/';
    const MODELS = {
        lv: HF + 'lv/lv_LV/aivars/medium/lv_LV-aivars-medium.onnx',
        en: HF + 'en/en_US/hfc_female/medium/en_US-hfc_female-medium.onnx'
    };
    const ORT_BASE  = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/';
    const PHONEMIZE = 'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize';
    const CALMER = 0.5;        // mazāk nejaušības runā, lai vārdi katrreiz skan vienādi un skaidrāk
    const SLOWER = 1.15;       // lēnāka un skaidrāka runa

    const voices = {};
    const clips = new Map();
    let phonemizer = null;
    let lines = null;

    const loadScript = src => new Promise((ok, fail) => {
        const s = Object.assign(document.createElement('script'), { src, onload: ok, onerror: fail });
        document.head.append(s);
    });

    // Lejupielāde ar progresu, saglabā kešatmiņā nākamajām reizēm
    async function download(url, onProgress) {
        let cache = null;
        try {
            cache = await caches.open('drosaparole-balss');
            const hit = await cache.match(url);
            if (hit) return hit.arrayBuffer();
        } catch { cache = null; }

        const res = await fetch(url);
        if (!res.ok) throw new Error(`${res.status} ${url}`);
        const total = +res.headers.get('Content-Length') || 0;
        const reader = res.body.getReader();
        const parts = [];
        let loaded = 0;
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            parts.push(value);
            loaded += value.length;
            if (total && onProgress) onProgress(loaded / total);
        }
        const blob = new Blob(parts);
        try { await cache?.put(url, new Response(blob)); } catch {}
        return blob.arrayBuffer();
    }

    async function loadEngine() {
        await Promise.all([loadScript(ORT_BASE + 'ort.min.js'), loadScript(PHONEMIZE + '.js')]);
        ort.env.wasm.wasmPaths = ORT_BASE;
        ort.env.wasm.numThreads = 1;
        await newPhonemizer();
    }

    // Izrunas bibliotēka pēc apmēram 150 izsaukumiem nobrūk, tāpēc to laikus izveido no jauna
    const MAX_CALLS = 100;
    let calls = 0;

    async function newPhonemizer() {
        phonemizer = await createPiperPhonemize({
            print: line => lines?.push(line),
            printErr: line => lines?.push(line),
            locateFile: f => f.endsWith('.wasm') ? PHONEMIZE + '.wasm' : f.endsWith('.data') ? PHONEMIZE + '.data' : f
        });
        calls = 0;
    }

    // Izlabo eSpeak kļūdas, piemēram, lieku svītru vārdā „zvaigznīte“ un dubultus garumus
    const cleanPhonemes = p => [...p.join('').replace(/-/g, '').replace(/ːː+/g, 'ː').replace(/lː/g, 'l').replace(/ieː/g, 'ie')];

    let engine = null;

    function load(lang, onProgress) {
        if (!voices[lang]) {
            voices[lang] = (async () => {
                engine ??= loadEngine();
                await engine;
                const config = JSON.parse(new TextDecoder().decode(await download(MODELS[lang] + '.json')));
                const session = await ort.InferenceSession.create(await download(MODELS[lang], onProgress), { executionProviders: ['wasm'] });
                return { config, session };
            })();
            voices[lang].catch(() => { delete voices[lang]; engine = null; });
        }
        return voices[lang];
    }

    // Teksts uz fonēmām ar eSpeak, tad uz modeļa numuriem pēc modeļa paša tabulas
    async function phonemeIds(text, config) {
        if (calls++ >= MAX_CALLS) await newPhonemizer();
        lines = [];
        phonemizer.callMain(['-l', config.espeak.voice, '--input', JSON.stringify([{ text }]), '--espeak_data', '/espeak-ng-data']);
        const line = lines.find(l => l.includes('{"phoneme_ids"'));
        lines = null;
        if (!line) return [];
        const { phonemes } = JSON.parse(line.slice(line.indexOf('{"phoneme_ids"')));
        const map = config.phoneme_id_map;
        const ids = [...map['^'], ...map['_']];
        for (const p of cleanPhonemes(phonemes)) if (map[p]) ids.push(...map[p], ...map['_']);
        ids.push(...map['$']);
        return ids;
    }

    async function speak(text, { config, session }) {
        const ids = await phonemeIds(text, config);
        const { noise_scale, length_scale, noise_w } = config.inference;
        const feeds = {
            input: new ort.Tensor('int64', BigInt64Array.from(ids, BigInt), [1, ids.length]),
            input_lengths: new ort.Tensor('int64', BigInt64Array.from([ids.length], BigInt), [1]),
            scales: new ort.Tensor('float32', Float32Array.from([noise_scale * CALMER, length_scale * SLOWER, noise_w * CALMER]), [3])
        };
        if (Object.keys(config.speaker_id_map || {}).length) feeds.sid = new ort.Tensor('int64', BigInt64Array.from([0n]), [1]);
        return (await session.run(feeds)).output.data;
    }

    // Modelis vienlaikus runā tikai vienu tekstu, tāpēc pieprasījumi iet rindā
    let queue = Promise.resolve();
    const speakQueued = (text, voice) => {
        const run = queue.then(() => speak(text, voice));
        queue = run.catch(() => {});
        return run;
    };

    function toWav(pcm, rate) {
        const view = new DataView(new ArrayBuffer(44 + pcm.length * 2));
        const text = (o, s) => [...s].forEach((c, i) => view.setUint8(o + i, c.charCodeAt(0)));
        text(0, 'RIFF'); view.setUint32(4, 36 + pcm.length * 2, true); text(8, 'WAVEfmt ');
        view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
        view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true);
        view.setUint16(32, 2, true); view.setUint16(34, 16, true);
        text(36, 'data'); view.setUint32(40, pcm.length * 2, true);
        pcm.forEach((v, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true));
        return new Blob([view], { type: 'audio/wav' });
    }

    // Visu zīmi runā vienā teikumā, jo modelis mācīts uz teikumiem un atrautas zilbes izrunā neskaidri
    function clip(lang, text) {
        const key = lang + '|' + text;
        if (!clips.has(key)) {
            const p = load(lang).then(async voice => {
                return URL.createObjectURL(toWav(await speakQueued(text, voice), voice.config.audio.sample_rate));
            });
            p.catch(() => clips.delete(key));
            clips.set(key, p);
        }
        return clips.get(key);
    }

    return { load, clip };
})();
