# "VIP өрөө" (PC room) cut: timeline.json + voice track (dry; the mix adds the room).
# Voices: ElevenLabs eleven_v4. Guy = Bilguun (g0 + sigh new; g1-g3 reused from the court ad, same voice and words),
# friend = Sokoo, Nocher = Jessica (n2 "Би апп." reused from the date ad; n0/n1 fall back to placeholder/ until made).
# Exactly 1.000 s of silence before "Би апп.". Last line: guy + friend sigh "За за..." together.
import json, wave, os, numpy as np
FPS=30; SR=48000; HERE=os.path.dirname(os.path.abspath(__file__))
P=[("O",["g0"],0,"Хөөе Nocher! Баасан гаригт 5 хүний VIP өрөө захиалчих!",0.15,"O_CU","joy","calm","sad"),
   ("N",["n0"],0,"5 хүн үү?",0.3,"N_ECU","joy","deadpan","sad"),
   ("O",["g1"],0,"Тийм! Групп чат дээр бүгд ирнэ гэсэн!",0.22,"O_MS","joy","deadpan","sad"),
   ("N",["n1"],0,"Захиаллаа. Баасан, 20:00, 5 хүн, VIP.",0.25,"N_FULL","joy","calm","sad"),
   ("O",["g2"],0,"Чи бол шилдэг нь!",0.22,"O_YES","joy","happy","sad"),
   ("-",None,2.3,"",0.35,"R_WIDE","sad","calm","sad"),               # HARD CUT: VIP room, 5 PCs, 3 empty chairs
   ("O",["g3"],0,"...Бүгд ирнэ гэсэн шүү дээ.",0.2,"R_GUY","sad","calm","sad"),
   ("F",["f0"],0,"За за, хоёулаа ядаж Premier дарах уу? Хөөе Nocher, чи хамт дарах уу?",0.4,"R_FRIEND","sad","calm","worried"),
   ("N",["n2"],0,"Би апп.",1.0,"R_MASCOT","sad","deadpan","worried"),
   ("B",["gs","fs"],0,"За за...",0.45,"R_TWO","sad","deadpan","sad")]
def rd(p):
    w=wave.open(p); return np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float32)/32768
def src(f):
    p=os.path.join(HERE,f'{f}.wav'); return p if os.path.exists(p) else os.path.join(HERE,'placeholder',f'{f}.wav')
used=[]; t=0.0; lines=[]; clips=[]
for i,(who,fs,sil,cap,gap,shot,oe,ne,fe) in enumerate(P):
    t+=gap
    if fs:
        parts=[rd(src(f)) for f in fs]; used+= [os.path.relpath(src(f),HERE) for f in fs]
        n=max(len(p) for p in parts); a=np.zeros(n,np.float32)
        for p in parts: a[:len(p)]+=p*(0.8 if len(parts)>1 else 1.0)
    else: a=np.zeros(int(sil*SR),np.float32)
    d=len(a)/SR; env=[]
    for k in range(int(np.ceil(d*FPS))):
        seg=a[int(k*SR/FPS):int((k+1)*SR/FPS)]; env.append(float(np.sqrt(np.mean(seg**2))) if len(seg) else 0.0)
    m=max(env) or 1; env=[round(min(1,(e/m)**0.7*1.15),3) if fs else 0 for e in env]
    lines.append(dict(i=i,who=who,cap=cap,a=round(t*FPS),b=round((t+d)*FPS),shot=shot,oe=oe,ne=ne,fe=fe,env=env,t0=round(t,4),dur=round(d,4),files=fs or []))
    if fs: clips.append((t,a,i))
    t+=d
L=lines
L[3]['split']=[int(L[3]['dur']*FPS*0.3),'CARD']
card_in=L[3]['a']+L[3]['split'][0]-3
sceneB=L[5]['a']-3
pull=(round((t+0.7)*FPS), round((t+2.5)*FPS)); card=(pull[1], round((t+4.7)*FPS)); total=card[1]
out=np.zeros(int(total/FPS*SR)+SR,np.float32)
for s,a,i in clips: o=int(round(s*SR)); out[o:o+len(a)]+=a
out=out[:int(total/FPS*SR)]
w=wave.open(os.path.join(os.environ.get('NOCHER_ROOT', os.getcwd()),'public/nocher/pc_voice.wav'),'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((np.clip(out,-1,1)*32767).astype(np.int16).tobytes()); w.close()
json.dump(dict(fps=FPS,total=total,lines=lines,wide=[-1,-1],pull=pull,card=card,reveal=0,reveal_f=10**6,card_in=card_in,flip=10**6,
               scene_b=sceneB,bub_a=[],bub_b=[],title=[sceneB,sceneB+70],voice_clips=[[round(s,4),round(len(a)/SR,4),i] for s,a,i in clips]),
          open(os.path.join(HERE,'..','timeline.json'),'w'),ensure_ascii=False)
print('total',total,round(total/FPS,2),'s; scene B at',sceneB,'card_in',card_in,'pull',pull,'card',card)
print('pause before "Би апп.":', round(L[8]['t0']-(L[7]['t0']+L[7]['dur']),4),'s')
print('voice files:', ', '.join(used))
for l in L: print(l['i'],l['who'],l['shot'],l['a'],l['b'])
