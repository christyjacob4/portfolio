# Turns the JSON written by train_reg.py into data.ts (the numbers the figures read).
# Run: python make_data.py out.json <mnist_dir>   (from this folder)
import json, sys
from torchvision import datasets
r=json.load(open(sys.argv[1]))
def hexw(rows): return [''.join('%02x'%(v+128) for v in row) for row in rows]
out={}
out['META']=r['meta']
out['CURVES']={n:{'mean':[[round(v,3) for v in row] for row in c['mean']],'final':c['final']} for n,c in r['curves'].items()}
sh=r['shuffled']; t3=r['true300']
out['SHUFFLED']={'every':3,'train':sh['train_acc'][2::3],'test':sh['test_acc'][2::3],'trueTrain':t3['train_acc'][2::3],'trueTest':t3['test_acc'][2::3]}
out['NEVER_LIT']=r['never_lit_pixels']; out['NEVER_LIT_RMS']=r['never_lit_norm']; out['RMS_ALL']=r['rms_all']
w=r['weights']; out['WEIGHTS']={'scale':w['scale'],'init':hexw(w['init']),'none':hexw(w['none']),'decay':hexw(w['decay'])}
out['HIST']=r['hist']; out['KNOCK']=r['knock']; out['SEVEN_PIXELS']=r['seven']['pixels']; out['NETS7']=r['nets7']; out['DEEP']=r['deep']; out['LADDER']=r['ladder']
tr=datasets.MNIST(sys.argv[2],train=True)
X=tr.data[:1000].float().view(1000,784)
mask=''.join(str(v) for v in (X.max(0).values==0).int().tolist())
hdr="""// Measured by train_reg.py (same folder): the numbers and curves of the post. Generated, do not edit.
// 784-128-10 network, first 1,000 training digits, AdamW lr 0.001, batch 64, 100 epochs, mean of 5 seeds.
"""
open('data.ts','w').write(hdr+"export const DATA = "+json.dumps(out,separators=(',',':'))+"\n\n/** 784 characters: 1 where a pixel is black in all 1,000 training digits. */\nexport const NEVER_MASK = \""+mask+"\"\n")
print(r['deep']['sigmoid']['grad_by_layer'][:3], r['deep']['plain']['grad_by_layer'][:3])
