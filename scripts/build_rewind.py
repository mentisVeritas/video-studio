# Сборка scenarios/rewind-ugu.json: тайминги из длин реплик. Повторный запуск после voice.py подхватывает настоящие.
import json,sys,subprocess
sys.path.insert(0,'scripts')
P='scenarios/rewind-ugu.json'
L=lambda s,t,at=0:{"speaker":s,"text":t,"at":at}
scenes=[
 ("slam",[L("katya","Да делай что хочешь!"),L("narrator","Думаете, всё началось здесь?")]),
 ("standoff",[L("dima","Опять ты начинаешь!"),L("katya","Я начинаю?!")]),
 ("dishes",[L("katya","Мог бы хоть раз помыть посуду."),L("dima","А ты могла бы не пилить.")]),
 ("door",[L("katya","Представляешь, что сегодня было…"),L("dima","Угу.")]),
 ("freeze",[L("narrator","Вот она. Не посуда и не крик. Всего одно «угу».")]),
 ("retake",[L("dima","У меня голова кипит. Дай пять минут, и расскажешь."),L("katya","Хорошо.")]),
 ("final",[L("narrator","Перемотки в жизни нет. Зато есть следующее «угу», которое можно не сказать.")]),
]
# pre-roll (перемотка/действие до первой реплики), паузы между репликами, хвост
pre={"slam":0.7,"standoff":1.25,"dishes":1.25,"door":1.9,"freeze":0.5,"retake":1.5,"final":0.6}
gap={"slam":0.7,"standoff":0.25,"dishes":0.35,"door":0.9,"retake":0.6}
tail={"slam":0.5,"standoff":0.35,"dishes":0.4,"door":1.0,"freeze":0.7,"retake":1.3,"final":2.2}
def length(prev,k,l):
    if prev and 'end' in prev[k]: return prev[k]['end']-prev[k]['start']
    return max(0.8,len(l['text'])/14+0.35)
old=None
try: old=json.load(open(P))
except Exception: pass
out=[]
for i,(n,lines) in enumerate(scenes):
    prev=old["scenes"][i]["lines"] if old else None
    at=pre[n]
    for k,l in enumerate(lines):
        d=length(prev,k,l)
        l["at"]=round(at,2); at+=d+gap.get(n,0.4)
    at-=gap.get(n,0.4)
    dur=round((at+tail[n])*30)/30
    out.append({"type":"shot","shot":n,"duration":round(dur,4),"transition":"none" if i else "none","lines":lines,
      "data":{"cues":[[l["at"],round(l["at"]+length(prev,k,l),2)] for k,l in enumerate(lines)]}})
sc={"id":"rewind-ugu","title":"Перемотка","genre":"story","look":"вечерняя кухня: от синей ночи к закатной перемотке назад, рисованные герои, пузыри, часы в углу, тихое пианино","style":"rewind","format":"9:16","fps":30,"subtitles":False,
 "voice":{"mode":"none","provider":"elevenlabs","language":"ru","model":"eleven_multilingual_v2","speakers":{
   "katya":{"voiceId":"f2EQNLHF7rLwSqoOy0ZY","stability":0.35,"style":0.55},
   "dima":{"voiceId":"0BcDz9UPwL3MpsnTeUlO","stability":0.35,"style":0.5},
   "narrator":{"voiceId":"vQxSi2EuaRWwBw3nn6dK","stability":0.5,"style":0.25}}},
 "music":{"file":"rewind-piano.mp3","volume":0.28,"duck":0.14},"scenes":out}
if True:
    t=0;S={};sfx=[]
    for s in out:
        S[s["shot"]]=t; t+=s["duration"]
    for n in ("standoff","dishes","door"): sfx.append({"file":"sfx-rewind.mp3","at":round(S[n],2),"volume":0.45,"dur":1.0})
    sfx+=[{"file":"sfx-low-hit.mp3","at":0.15,"volume":0.6},{"file":"sfx-stop.mp3","at":round(S["freeze"],2),"volume":0.3},
          {"file":"sfx-whoosh.mp3","at":round(S["retake"],2),"volume":0.35}]
    sc["sfx"]=sfx
    ugu=S["door"]+out[3]["lines"][1]["at"]
    import os; os.makedirs('out',exist_ok=True)
    json.dump({"total":t,"mute":[ugu-0.15,S["freeze"]+0.3],"starts":S},open('out/rewind-ugu.tl.json','w'))
if old and old.get('voice',{}).get('track'):
    sc['voice'].update({k:old['voice'][k] for k in ('track','speech') if k in old['voice']})
json.dump(sc,open(P,'w'),ensure_ascii=False,indent=2)
print({s["shot"]:s["duration"] for s in out}, sum(s["duration"] for s in out))
