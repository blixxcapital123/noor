import sys, json, subprocess, os, re
if sys.argv[1] == '--master':
    d = sys.argv[2]; m = open(d+'/master0.m3u8').read(); info = re.findall(r'(#EXT-X-STREAM-INF:[^\n]*RESOLUTION=[^\n]*)\n(\S+)', m); a = re.findall(r'URI="([^"]+)"', m); o = ['#EXTM3U', '#EXT-X-VERSION:7', '#EXT-X-INDEPENDENT-SEGMENTS']
    for i, (u, n) in enumerate(zip(a, ('Trilha original', 'Trilha suave'))): o.append(f'#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="au",NAME="{n}",LANGUAGE="zxx",DEFAULT={"YES" if i == 0 else "NO"},AUTOSELECT={"YES" if i == 0 else "NO"},URI="{u}"')
    for l, n in (('pt-BR', 'Português'), ('en', 'English')): o.append(f'#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="sub",NAME="{n}",LANGUAGE="{l}",DEFAULT=NO,AUTOSELECT=YES,FORCED=NO,URI="{l}.m3u8"')
    for s, u in info: o += [re.sub(r'AUDIO="[^"]+"', 'AUDIO="au"', s)+',SUBTITLES="sub"', u]
    open(d+'/master.m3u8', 'w').write('\n'.join(o)+'\n'); os.remove(d+'/master0.m3u8'); sys.exit()
k, out = sys.argv[1:3]; e = json.loads(subprocess.check_output(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'catalog.mjs'), '--json']))[k]
T = [(3, 6), (6.2, 10), (10.2, 14), (14.2, 19)]; f = lambda s: f'00:00:{s:06.3f}'
for i, l in enumerate(('pt-BR', 'en')):
    open(f'{out}/{l}.vtt', 'w').write('WEBVTT\n\n'+'\n\n'.join(f'{f(a)} --> {f(b)}\n{x[i]}' for (a, b), x in zip(T, e['lines']))+'\n'); open(f'{out}/{l}.m3u8', 'w').write(f'#EXTM3U\n#EXT-X-TARGETDURATION:21\n#EXT-X-VERSION:3\n#EXT-X-PLAYLIST-TYPE:VOD\n#EXTINF:21.0,\n{l}.vtt\n#EXT-X-ENDLIST\n')
