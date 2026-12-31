#!/usr/bin/env bash
# Monta os curtas originais e gera HLS adaptativo (360p/480p/720p, 2 áudios, 2 legendas). Uso: pack-media.sh <pasta-dos-renders> [cena_ep...]
set -euo pipefail; S=${1:?informe a pasta dos renders}; shift || true; R="$(cd "$(dirname "$0")/.." && pwd)"; O="$R/services/video-origin/media"; W=$(mktemp -d); trap 'rm -rf "$W"' EXIT; mkdir -p "$O"
[ -f "$W/a.wav" ] || python3 "$R/scripts/music.py" "$W"
# Sem os quadros animados prontos, usa a ilustração com movimento de câmera; rode de novo quando o render terminar.
for d in ${@:-$(cd "$R/art/cards" && ls *_*.png | sed s/.png//)}; do F="$S/v_$d"; n=${d%_*}; [ -f "$S/${n}_port.jpg" ] || continue; K=parado; [ -f "$F/done" ] && K=animado; [ "$(cat "$O/$d/tipo" 2>/dev/null)" = $K ] && continue; T="$W/$d"; mkdir -p "$T" "$O/$d"
  L="$S/${n}_land.jpg"; P="$S/${n}_port.jpg"; V="scale=1280:720:flags=lanczos,setsar=1,fps=24,format=yuv420p"
  if [ $K = animado ]; then M=(-framerate 6 -i "$F/%04d.jpg"); MV="minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:vsbmc=1:scd=fdiff,tpad=stop_mode=clone:stop_duration=1,trim=duration=8,setpts=PTS-STARTPTS,$V"
  else U="$S/${n}_uni.jpg"; [ -f "$U" ] || U="$L"; M=(-loop 1 -t 8 -i "$U"); MV="scale=1600:-2,crop=1280:720:'(iw-1280)*t/8':'(ih-720)*0.6',$V"; fi
  # abertura 3s · cartão de título 3s · animação 8s · plano final 5s · encerramento 2s = 21s
  ffmpeg -v error -y -loop 1 -t 3 -i "$R/art/cards/abertura.png" -loop 1 -t 3 -i "$L" -loop 1 -t 3 -i "$R/art/cards/$d.png" "${M[@]}" -loop 1 -t 5 -i "$P" -loop 1 -t 2 -i "$R/art/cards/fim.png" -filter_complex \
   "[0]$V,fade=in:0:12,fade=out:60:12[a];[1]scale=2560:-2,zoompan=z='1+on*0.0009':x='iw*0.02':y='ih*0.1':d=1:s=1280x720:fps=24,setsar=1[b0];[2]scale=1280:720,fps=24,format=rgba[c];[b0][c]overlay=shortest=1,format=yuv420p,fade=in:0:10[b];[3]$MV[m];[4]scale=1920:-2,crop=1920:1080:0:'min(ih-1080,(ih-1080)*(0.45-0.35*t/5))',$V[p];[5]$V,fade=in:0:10,fade=out:36:12[e];[a][b][m][p][e]concat=n=5:v=1,format=yuv420p[v]" -map "[v]" -c:v libx264 -crf 14 -preset veryfast "$T/m.mp4"
  python3 "$R/scripts/subs.py" "$d" "$O/$d"
  ffmpeg -v error -y -i "$T/m.mp4" -i "$W/a.wav" -i "$W/b.wav" -filter_complex "[0:v]split=3[x][y][z];[x]scale=640:360[v0];[y]scale=854:480[v1];[z]copy[v2];[1:a]atrim=0:21,afade=out:st=19:d=2[a0];[2:a]atrim=0:21,afade=out:st=19:d=2[a1]" \
   -map "[v0]" -map "[v1]" -map "[v2]" -map "[a0]" -map "[a1]" -c:v libx264 -preset medium -profile:v main -g 48 -keyint_min 48 -sc_threshold 0 -b:v:0 500k -maxrate:v:0 600k -bufsize:v:0 1M -b:v:1 1M -maxrate:v:1 1.2M -bufsize:v:1 2M -b:v:2 2.4M -maxrate:v:2 2.8M -bufsize:v:2 5M -c:a aac -b:a 128k -ac 2 \
   -f hls -hls_time 4 -hls_playlist_type vod -hls_segment_type fmp4 -hls_flags independent_segments -master_pl_name master0.m3u8 -hls_segment_filename "$O/$d/%v_%03d.m4s" -var_stream_map "v:0,agroup:au v:1,agroup:au v:2,agroup:au a:0,agroup:au,language:zxx,name:original,default:yes a:1,agroup:au,language:zxx,name:suave" "$O/$d/%v.m3u8"
  python3 "$R/scripts/subs.py" --master "$O/$d"; echo $K > "$O/$d/tipo"; echo "empacotado $d ($K)"; done
