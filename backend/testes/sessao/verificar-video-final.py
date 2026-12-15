import sys,pathlib,subprocess,re
sys.path.insert(0,str(pathlib.Path('work/video-tools').resolve()))
import imageio_ffmpeg
p='outputs/barberflow/frontend/public/videos/barbearia-fundo.mp4'
meta=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-i',p],capture_output=True,text=True).stderr
m=re.search(r'Duration: (\d+):(\d+):(\d+\.\d+)',meta)
d=int(m[1])*3600+int(m[2])*60+float(m[3]);assert 53<=d<=54,d
print('Verified duration: '+str(d)+' seconds; optimized size: '+str(pathlib.Path(p).stat().st_size)+' bytes')
