#!/usr/bin/env python3
"""Reproduce compact tile impacts from pinned, licensed public recordings."""
import base64, hashlib, json, pathlib, subprocess, urllib.request, array, sys
OUT=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else 'domino-cuts')
OUT.mkdir(parents=True,exist_ok=True)
SOURCES={
 329098:('https://cdn.freesound.org/previews/329/329098_3035766-hq.mp3','487fd47f2a611b275b7b2263757035a1fc91abea285349ec42d2e7acdf6039bf','Macif'),
 329099:('https://cdn.freesound.org/previews/329/329099_3035766-hq.mp3','3dfdeabd0ef01cc12d3af6f10142c5e07ce9e4480e0c075d14db24bcc57375cb','Macif'),
 329100:('https://cdn.freesound.org/previews/329/329100_3035766-hq.mp3','21547f79eae38ae1ae7f494e0ac4fffaddf61258baca5ea9888040611197afe0','Macif'),
 705347:('https://cdn.freesound.org/previews/705/705347_15297425-hq.mp3','83d157f0535fe5f07171d9a37feff3dca0204184eaa8ede3b8bdd5d00f6b4a96','UnycodeAdmin'),
 705348:('https://cdn.freesound.org/previews/705/705348_15297425-hq.mp3','1af8a11e4211e2321b201f19e5d04befe191cf774ef387145bb414360d488fcb','UnycodeAdmin'),
 705350:('https://cdn.freesound.org/previews/705/705350_15297425-hq.mp3','eb2f04b25376463bfa3fcd16a63d8a9f00ec4b02685200e054698c7ecb738534','UnycodeAdmin')}
# Onsets inspected at 5 ms resolution. Short dry impacts, no synthetic overlay.
CUTS={
 'lay-1':(705347,.030,.19),'lay-2':(329099,2.48,.23),'lay-3':(329100,.625,.23),
 'draw-1':(705348,.60,.20),'draw-2':(705348,1.02,.20),
 'knock-1':(329098,1.25,.20),'knock-2':(329098,2.70,.20),
 'shuffle-1':(705350,.58,.94),'shuffle-2':(705350,2.56,.75)}
for sid,(url,digest,creator) in SOURCES.items():
    p=OUT/f'{sid}.mp3'
    if not p.exists():
        with urllib.request.urlopen(url,timeout=20) as r: p.write_bytes(r.read(8000001))
    assert hashlib.sha256(p.read_bytes()).hexdigest()==digest, f'Source hash mismatch: {sid}'
data={}; manifest=[]
for name,(sid,start,duration) in CUTS.items():
    p=OUT/f'{sid}.mp3'; dst=OUT/f'{name}.mp3'
    raw=subprocess.check_output(['ffmpeg','-v','error','-ss',str(start),'-i',str(p),'-t',str(duration),'-af','highpass=f=70','-ac','1','-ar','44100','-f','f32le','pipe:1'])
    samples=array.array('f',raw)
    if sys.byteorder!='little': samples.byteswap()
    peak=max(map(abs,samples)); assert peak>.01
    # Match levels; preserve real attack and a short decay.
    gain=.68/peak
    for i in range(len(samples)):
        samples[i]*=gain*min(1,i/88,(len(samples)-1-i)/882)
    if sys.byteorder!='little': samples.byteswap()
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','44100','-ac','1','-i','pipe:0','-codec:a','libmp3lame','-b:a','64k',str(dst)],input=samples.tobytes(),check=True)
    encoded=base64.b64encode(dst.read_bytes()).decode()
    data[name]=encoded
    url,digest,creator=SOURCES[sid]
    manifest.append({'clip':name,'source':f'https://freesound.org/people/{creator}/sounds/{sid}/','preview':url,'license':'CC0 1.0','sourceSha256':digest,'startSeconds':start,'durationSeconds':duration,'outputSha256':hashlib.sha256(dst.read_bytes()).hexdigest()})
    print('DOMINO_MP3 '+name+' '+encoded)
(OUT/'manifest-cuts.json').write_text(json.dumps(manifest,indent=2))
(OUT/'tile-recordings.js').write_text('/* Real recorded domino impacts: CC0 Macif and UnycodeAdmin. See docs/marble-audio-sources.md and scripts/prepare-domino-cuts.py. */\nglobalThis.JARGON_TILE_RECORDINGS=Object.freeze('+json.dumps(data,indent=2)+');\n')
