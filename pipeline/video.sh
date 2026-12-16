set -e
node tests/grabar.cjs >work/v6/take.log 2>&1
python pipeline/tiempos.py show6
ffmpeg -y -v error -f concat -safe 0 -i work/show6/timing.txt -ss "$(cat work/show6/delay.txt)" -i work/show6/audio.webm -fps_mode vfr -c:v libx264 -preset fast -crf 22 -pix_fmt yuv420p -af volume=2dB -c:a aac -b:a 160k -shortest -movflags +faststart docs/horizonte6.mp4
ffprobe -v error -show_entries stream=duration,codec_name,nb_frames,width,height docs/horizonte6.mp4
