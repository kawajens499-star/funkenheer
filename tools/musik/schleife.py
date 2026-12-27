# sucht eine Schleife: Stelle a und b klingen gleich (Klangbild und Welle), Länge im gewünschten Bereich
import sys,subprocess as sp,numpy as np
f,out,mi,ma=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]); SR=44100
x=np.frombuffer(sp.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).copy()
H=2205;n=(len(x)-4096)//H; S=np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(x,4096)[::H][:n]*np.hanning(4096),axis=1)); fr=np.fft.rfftfreq(4096,1/SR); ed=np.geomspace(60,8000,61); B=np.stack([S[:,(fr>=a)&(fr<max(b,a+11))].sum(1) for a,b in zip(ed[:-1],ed[1:])],1); L=np.log(B+1e-3); L-=L.mean(1,keepdims=True); E=np.sqrt((x[:n*H].reshape(n,H)**2).mean(1)); t=H/SR; W=int(4/t); best=[]
ok=np.convolve(E,np.ones(20)/20,'same')>np.median(E)*.45
C=L/np.linalg.norm(L,axis=1,keepdims=True)
for lag in range(int(mi/t),int(ma/t)):
    if lag+2*W>=n: break
    s=(C[:-lag]*C[lag:]).sum(1); c=np.convolve(s,np.ones(W)/W,'valid')
    for a in np.argsort(c)[-6:]:
        a0=a+W//2
        if a0*t>.5 and ok[a0] and ok[min(n-1,a0+lag)] and ok[a0:a0+lag].mean()>.93: best.append((c[a],a0,lag))
best.sort(reverse=True); r=[]
for c,a,lag in best[:500]:
    A=a*H; w=x[A:A+SR*2]; q=x[A+lag*H-H:A+lag*H+SR*2+H]; F=np.fft.irfft(np.fft.rfft(q,2**18)*np.conj(np.fft.rfft(w,2**18)))[:2*H]; d=int(F.argmax()); v=q[d:d+len(w)]; k=float((v*w).sum()/np.sqrt((v**2).sum()*(w**2).sum()+1e-9)); r.append((c+k,c,k,A,A+lag*H-H+d))
r.sort(reverse=True); _,c,k,A,Z=r[0]; R=int(.2*SR); y=x[A:Z].copy()
# Datei: .2 s Vorlauf (Ende der Schleife) + Schleife + .2 s Nachlauf, Naht weich überblendet
g=int(float(sys.argv[5] if len(sys.argv)>5 else .06)*SR); fade=np.linspace(0,1,g); y[-g:]=y[-g:]*np.sqrt(1-fade)+x[A-g:A]*np.sqrt(fade) if A>g else y[-g:]
y=np.concatenate([y[-R:],y,y[:R]]); y.astype(np.float32).tofile('t.raw' if 0 else out+'.raw')
print(out,'klangbild %.3f welle %.2f von %.1f bis %.1f = %.1f s'%(c,k,A/SR,Z/SR,(Z-A)/SR))
sp.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i',out+'.raw','-af','loudnorm=I=-18.3:TP=-1.5:LRA=9:linear=true','-ar',str(SR),'-c:a','libmp3lame','-b:a','64k',out+'.mp3'])
