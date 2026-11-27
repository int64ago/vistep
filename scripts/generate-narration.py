#!/usr/bin/env python3
"""Produce static bilingual narration with measured chapter windows, never time-stretched speech.
The service is used during content production only; readers and CI use committed audio.
"""
import argparse, array, asyncio, hashlib, json, subprocess, wave
from pathlib import Path
import edge_tts
import imageio_ffmpeg

ROOT = Path(__file__).resolve().parents[1]
RATE = 44100
VOICES = {'zh': 'zh-CN-XiaoxiaoNeural', 'en': 'en-US-AvaMultilingualNeural'}
parser = argparse.ArgumentParser()
scope = parser.add_mutually_exclusive_group()
scope.add_argument('--missing', action='store_true', help='Only render films missing a committed soundtrack in either language')
scope.add_argument('--only', nargs='+', help='One or more topic slugs; omit to produce the whole collection')
parser.add_argument('--workers', type=int, default=3)
args = parser.parse_args()
ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
cache = ROOT / '.voice-cache'; cache.mkdir(exist_ok=True)
out = ROOT / 'public/narration'; out.mkdir(exist_ok=True)
script_path = ROOT/'src/data/narration.json'
scripts = json.loads(script_path.read_text())
original_scripts = json.loads(script_path.read_text())
selected = set(args.only or scripts)
unknown = selected - scripts.keys()
if unknown: raise SystemExit('Unknown topics: '+', '.join(sorted(unknown)))
manifest_path = ROOT/'src/data/audio-manifest.json'
manifest = json.loads(manifest_path.read_text())
if args.missing:
    selected = {
        slug for slug in scripts
        if any(
            not (src := manifest.get(slug, {}).get(locale, {}).get('src'))
            or not (ROOT / 'public' / src.lstrip('/')).is_file()
            for locale in VOICES
        )
    }
    if not selected:
        print('All recorded soundtracks are present.')
        raise SystemExit(0)
    print(f'Recording {len(selected)} films with missing soundtracks.', flush=True)

def command(*values):
    result = subprocess.run([ffmpeg, '-hide_banner', '-loglevel', 'error', '-y', *map(str, values)], capture_output=True)
    if result.returncode: raise RuntimeError(result.stderr.decode()[:500])

def duration(path):
    with wave.open(str(path), 'rb') as file: return file.getnframes()/file.getframerate()

async def main():
    available = {v['ShortName'] for v in await edge_tts.list_voices()}
    if not set(VOICES.values()).issubset(available): raise RuntimeError('Configured voice is unavailable; choose and review a replacement.')
    semaphore = asyncio.Semaphore(max(1, min(args.workers, 4)))
    async def synthesize(slug, locale, index, cue):
        fingerprint = hashlib.sha256(('edge-tts-v2|'+VOICES[locale]+'|rate=+0%|'+cue[locale]).encode()).hexdigest()
        raw = cache/(fingerprint+'.mp3')
        trimmed = cache/(fingerprint+'-normalized.wav')
        async with semaphore:
            if not raw.exists():
                for attempt in range(4):
                    try:
                        temporary = raw.with_suffix('.part')
                        await edge_tts.Communicate(cue[locale], VOICES[locale], rate='+0%').save(str(temporary))
                        if temporary.stat().st_size < 1000: raise RuntimeError('Empty synthesis output')
                        temporary.replace(raw)
                        break
                    except Exception:
                        if attempt == 3: raise
                        await asyncio.sleep(2 ** (attempt + 1))
            if trimmed.exists():
                try:
                    valid_cache = 2 <= duration(trimmed) <= 120
                except (wave.Error, EOFError):
                    valid_cache = False
                if not valid_cache:
                    trimmed.unlink()
            if not trimmed.exists():
                normalized_temp = trimmed.with_suffix('.part.wav')
                trim_temp = trimmed.with_suffix('.trim.wav')
                await asyncio.to_thread(command, '-filter_threads', 1, '-i', raw, '-af',
                    'silenceremove=start_periods=1:start_duration=0.02:start_threshold=-48dB,areverse,silenceremove=start_periods=1:start_duration=0.02:start_threshold=-48dB,areverse',
                    '-ar', RATE, '-ac', 1, '-c:a', 'pcm_s16le', trim_temp)
                # Separate the reverse/trim graph from loudnorm: some FFmpeg builds
                # abort when the buffered reverse frames end during loudnorm flushing.
                await asyncio.to_thread(command, '-filter_threads', 1, '-i', trim_temp,
                    '-af', 'loudnorm=I=-18:TP=-2:LRA=7',
                    '-ar', RATE, '-ac', 1, '-c:a', 'pcm_s16le', normalized_temp)
                if not 2 <= duration(normalized_temp) <= 120:
                    raise RuntimeError(f'{slug}/{locale}/{index}: invalid normalized speech duration')
                normalized_temp.replace(trimmed)
            seconds = duration(trimmed)
            if seconds < 2: raise RuntimeError(f'{slug}/{locale}/{index}: implausibly short speech')
            print(f'{slug}/{locale}/{index+1}: {seconds:.2f}s', flush=True)
            return (slug, locale, index), (trimmed, seconds)
    jobs = [synthesize(slug, locale, i, cue) for slug, film in scripts.items()
            if slug in selected for locale in VOICES for i, cue in enumerate(film['cues'])]
    rendered = dict(await asyncio.gather(*jobs))
    for slug, film in scripts.items():
        if slug not in selected: continue
        at = 0
        for i, cue in enumerate(film['cues']):
            # Both languages receive the same visual timing. Add breathing room, never acceleration.
            window = max(cue['seconds'], *(rendered[(slug, locale, i)][1] + 1.25 for locale in VOICES))
            cue['chapterAt'] = round(at, 2)
            cue['at'] = round(at + .45, 2)
            at += round(window * 2 + .49999) / 2
        film['duration'] = round(at, 2)
        if not 0 < at <= 300: raise RuntimeError(f'{slug}: {at}s exceeds the five-minute editorial ceiling or is empty; revise the script.')
        manifest.setdefault(slug, {})
        for locale, voice in VOICES.items():
            samples = array.array('h', [0]) * round(at * RATE)
            cues = []
            for i, cue in enumerate(film['cues']):
                source, seconds = rendered[(slug, locale, i)]
                with wave.open(str(source), 'rb') as file: part = array.array('h', file.readframes(file.getnframes()))
                start = round(cue['at'] * RATE)
                end = start + len(part)
                assert end <= len(samples)
                samples[start:end] = part
                cues.append({'at':cue['at'],'end':round(end/RATE,5),'text':cue[locale],'tempo':1})
            wav = cache/f'{slug}-{locale}-mix.wav'
            with wave.open(str(wav), 'wb') as file:
                file.setnchannels(1);file.setsampwidth(2);file.setframerate(RATE);file.writeframes(samples.tobytes())
            digest = hashlib.sha256(samples.tobytes()).hexdigest()[:12]
            filename = f'{slug}-{locale}-{digest}.mp3'
            command('-i', wav, '-codec:a', 'libmp3lame', '-b:a', '128k', out/filename)
            manifest[slug][locale] = {'src':'/narration/'+filename,'duration':at,'voice':voice,'provider':'Microsoft Edge online speech via edge-tts','sampleRate':RATE,'cues':cues}
            print(f'Assembled {filename}: {at:.1f}s', flush=True)
    # Integrators may register unrelated scenes while synthesis is in flight.
    # Preserve those additions, but never attach old recordings to changed selected scripts.
    latest_scripts = json.loads(script_path.read_text())
    for slug in selected:
        if latest_scripts.get(slug) != original_scripts[slug]:
            raise RuntimeError(f'{slug}: script changed during synthesis; review and rerun before committing metadata.')
        latest_scripts[slug] = scripts[slug]
    scripts.clear(); scripts.update(latest_scripts)
    latest_manifest = json.loads(manifest_path.read_text())
    for slug in selected:
        latest_manifest[slug] = manifest[slug]
    manifest.clear(); manifest.update(latest_manifest)
    # Commit all metadata only after every selected track has been assembled successfully.
    for path, value in [(script_path,scripts),(manifest_path,manifest)]:
        temporary = path.with_suffix('.json.tmp')
        temporary.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n');temporary.replace(path)
    timeline = {slug:{'duration':film['duration'],'chapters':[{k:cue[k] for k in ['id','title','titleEn','caption','captionEn']}|{'at':cue['chapterAt']} for cue in film['cues']]} for slug,film in scripts.items()}
    (ROOT/'src/data/film-timeline.json').write_text(json.dumps(timeline,ensure_ascii=False,indent=2)+'\n')
    tracks = {slug:{locale:{k:track[k] for k in ['src','duration','voice']} for locale,track in locales.items()} for slug,locales in manifest.items()}
    (ROOT/'src/data/audio-tracks.json').write_text(json.dumps(tracks,ensure_ascii=False,indent=2)+'\n')
    retained = {Path(track['src']).name for locales in manifest.values() for track in locales.values()}
    for path in out.glob('*.mp3'):
        if path.name not in retained: path.unlink()

asyncio.run(main())
