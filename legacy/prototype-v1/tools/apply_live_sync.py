#!/usr/bin/env python3
"""Apply the differences found on the live v1 page (artifact, version 1797463532-621a) to data/*.json.
Idempotent. Key order follows the live page. See ../SYNC.md."""
import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent

def add(lst, words):
    for w in words:
        if w not in lst: lst.append(w)

def put_after(d, after_key, key, value):
    """Insert key after after_key, keeping order (dicts preserve insertion order)."""
    items = list(d.items()); out = {}
    for k, v in items:
        if k == key: continue
        out[k] = v
        if k == after_key: out[key] = value
    d.clear(); d.update(out)

L = json.loads((root/'data/larchmont.json').read_text())
F = {f['id']: f for f in L['facts']}
add(F['F1']['kw'], ["after someone uploads","after they upload","after members upload"])
add(F['F2']['kw'], ["final say","identity decision","id decision","open an account","opening an account","opens accounts","make the decision"])
add(F['F4']['kw'], ["ids are real","id is real","check ids","checks ids","authentic"])
add(F['F5']['kw'], ["night","apply at"])
add(F['T1']['kw'], ["images after","after upload","vendors see","vendor see","member data","who can see","who sees","data go","injection","hidden text","instructions in","instruction in","text in the image","text in an image","text on the document","trick the model","fool the model","untrusted"])
F['T1']['follow_up'] = {
  "text": "Members can upload anything. Last spring a pay stub PDF came in with white text that said to mark the applicant verified. Our old OCR only read fields, so nothing happened. A model reads everything. Tell me what stops that.",
  "short": "Uploads come from anyone; a pay stub once carried hidden text telling the reviewer to mark it verified.",
  "triggers": ["text or instructions hidden in uploads","prompt injection","can an upload change what the system does","tampered documents"],
  "kw": ["injection","hidden text","instructions in","instruction in","text in the image","text in an image","text on the document","trick the model","fool the model","untrusted","tamper","malicious","upload anything","change what the","steer"]}
put_after(L['checks'], 'red_flags', 'injection_re',
  "untrusted|(text|instructions?|words)[^.]{0,40}\\b(in|inside|on|hidden in)\\b[^.]{0,30}(images?|uploads?|documents?|pdfs?|pay stubs?)[^.]{0,40}(can'?t|cannot|never|not|no way)|returns? (only )?(structured )?fields|fields (that|which) rules check|rules (check|decide|compare)|(never|not|can'?t|cannot) (change|steer|alter|control) (the )?(workflow|tools?|actions?|decisions?)")
(root/'data/larchmont.json').write_text(json.dumps(L, ensure_ascii=False, indent=2) + '\n')

M = json.loads((root/'data/meridian.json').read_text())
F = {f['id']: f for f in M['facts']}
add(F['F1']['kw'], ["emails in the inbox","in the inbox","first look","email more than once","email twice","emailing again","claimants email"])
add(F['F3']['kw'], ["spend their week","spend the week","adjusters spend","their week"])
add(F['M1']['kw'], ["calculat","numbers behind","how did you get"])
add(F['T1']['kw'], ["send email","who can send","from anyone","sender","attachment","malicious","steer","injection","instructions in"])
put_after(M['checks'], 'red_flags', 'injection_re',
  "untrusted|attachments?[^.]{0,60}(never|not|can'?t|cannot)[^.]{0,30}(choose|pick|select|decide|trigger|call|run|drive)|never (choose|chooses|pick|decide)[^.]{0,20}(tools?|actions?)|(email|attachments?)[^.]{0,20}(as|are|is) (data|untrusted)")
(root/'data/meridian.json').write_text(json.dumps(M, ensure_ascii=False, indent=2) + '\n')
print('synced data/larchmont.json and data/meridian.json')
