import sys,subprocess as sp,numpy as np
f,out=sys.argv[1:3];SR=44100
x=np.frombuffer(sp.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32);R=int(.2*SR)
np.concatenate([x[-R:],x,x[:R]]).tofile(out+'.raw')
sp.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i',out+'.raw','-af','loudnorm=I=-18.3:TP=-1.5:LRA=9:linear=true','-ar',str(SR),'-c:a','libmp3lame','-b:a','64k',out+'.mp3'])
