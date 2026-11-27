# "Үсчин" (barber) cut: timeline.json + voice track. ElevenLabs eleven_v4: guy = Bilguun, Nocher = Jessica, barber = Sokoo.
# Scene A (phone world, lines 0-4, booking card) -> hard cut -> scene B (barbershop, lines 5-12).
# Voice files: voice/<g|n|b><k>.wav cut from the ElevenLabs takes; a missing guy take falls back to placeholder/ (edge-tts).
# Exactly 1.000 s of silence on the mirror reveal before "Миний анхны үйлчлүүлэгч!".
import json, wave, os, numpy as np
FPS=30; SR=48000; HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.environ.get('NOCHER_ROOT', os.getcwd())
# (who, file|None, silent s, caption, pre-gap s, shot, guy expr, mascot expr); who F = the barber
P=[("O","g0",0,"Хөөе Nocher! Нэг цагийн дараа болзоотой. Үсээ засуулах хэрэгтэй байна!",0.15,"O_CU","worried","calm"),
   ("N","n0",0,"Ойрхон үсчин байна. Арван найман цагт сул.",0.3,"N_ECU","worried","calm"),
   ("O","g1",0,"Очер үнэхээр байхгүй юу?",0.25,"O_CU2","awe","calm"),
   ("N","n1",0,"Гурван товшилт. Очоод л сууна.",0.25,"CARD","awe","happy"),     # three taps, the card pops
   ("O","g2",0,"Чи бол шилдэг нь!",0.25,"O_YES","joy","happy"),
   ("-",None,1.8,"",0.35,"B_WIDE","calm","calm"),                               # HARD CUT: barbershop, title "Баасан, 18:00"
   ("O","g3",0,"Зүгээр л бага зэрэг засчих.",0.05,"B_GUY","calm","calm"),
   ("F","b0",0,"Ойлголоо.",0.3,"B_BARBER","calm","calm"),
   ("-",None,1.9,"",0.15,"B_CHOP","shock","calm"),                              # clipper buzz, hair shards fly
   ("-",None,1.0,"",0.0,"B_REVEAL","shock","calm"),                             # 1.0 s silent stare, ruined hair
   ("F","b1",0,"Миний анхны үйлчлүүлэгч!",0.0,"B_PROUD","shock","calm"),
   ("O","g4",0,"...Nocher...",0.4,"B_GUY2","sad","calm"),
   ("N","n2",0,"Чадвартай гэж хэлээгүй.",0.35,"B_MASCOT","sad","deadpan")]
def rd(p):
    w=wave.open(p); return np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float32)/32768
def src(f):
    p=os.path.join(HERE,f'{f}.wav')
    return p if os.path.exists(p) else os.path.join(HERE,'placeholder',f'{f}.wav')
used=[]; t=0.0; lines=[]; clips=[]
for i,(who,f,sil,cap,gap,shot,oe,ne) in enumerate(P):
    t+=gap
    if f: p=src(f); used.append(os.path.relpath(p,HERE)); a=rd(p)
    else: a=np.zeros(int(sil*SR),np.float32)
    d=len(a)/SR; env=[]
    for k in range(int(np.ceil(d*FPS))):
        seg=a[int(k*SR/FPS):int((k+1)*SR/FPS)]; env.append(float(np.sqrt(np.mean(seg**2))) if len(seg) else 0.0)
    m=max(env) or 1; env=[round(min(1,(e/m)**0.7*1.15),3) if f else 0 for e in env]
    lines.append(dict(i=i,who=who,cap=cap,a=round(t*FPS),b=round((t+d)*FPS),shot=shot,oe=oe,ne=ne,fe="calm",env=env,t0=round(t,4),dur=round(d,4)))
    if f: clips.append((t,a,i))
    t+=d
L=lines
taps=[L[3]['a']+4, L[3]['a']+11, L[3]['a']+18]; card_in=L[3]['a']+24
sceneB=L[5]['a']-3                          # = the frame the barbershop shot starts (world + camera switch together)
chop=[L[8]['a']-3, L[9]['a']-3]             # clipper run; the hair is ruined from chop[1] (the reveal cut) on
pull=(round((t+0.7)*FPS), round((t+2.5)*FPS)); card=(pull[1], round((t+5.5)*FPS)); total=card[1]
out=np.zeros(int(total/FPS*SR)+SR,np.float32)
for s,a,i in clips: o=int(round(s*SR)); out[o:o+len(a)]+=a
out=out[:int(total/FPS*SR)]
w=wave.open(ROOT+'/public/nocher/barber_voice.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((np.clip(out,-1,1)*32767).astype(np.int16).tobytes()); w.close()
json.dump(dict(fps=FPS,total=total,lines=lines,wide=[-1,-1],pull=pull,card=card,reveal=0,reveal_f=10**6,card_in=card_in,flip=10**6,
               scene_b=sceneB,bub_a=[],bub_b=[],title=[sceneB,sceneB+55],taps=taps,chop=chop,ruin=chop[1],
               voice_clips=[[round(s,4),round(len(a)/SR,4),i] for s,a,i in clips]),
          open(ROOT+'/src/videos/nocher_barber/timeline.json','w'),ensure_ascii=False)
json.dump(json.load(open(ROOT+'/src/videos/nocher_barber/timeline.json')),open(os.path.join(HERE,'..','timeline.json'),'w'),ensure_ascii=False)
print('voice files:',used)
print('total',total,round(total/FPS,2),'s; scene B at',sceneB,'card_in',card_in,'chop',chop,'pull',pull,'card',card)
print('silence on reveal:', round(L[10]['t0']-L[9]['t0'],4),'s')
for l in L: print(l['i'],l['who'],l['shot'],l['a'],l['b'])
