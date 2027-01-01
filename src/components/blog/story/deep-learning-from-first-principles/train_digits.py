# Trains the post's DigitClassifier exactly as the listing in the post does
# (784-128-10, SGD lr 0.01, batch 64, 5 epochs) and records everything the
# figures need. Run with: python train.py   (needs torch, torchvision, numpy)
import json, time, sys
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F
from torchvision import datasets

torch.set_num_threads(4)
tr = datasets.MNIST('./data', train=True); te = datasets.MNIST('./data', train=False)
Xtr = (tr.data.float()/255).view(-1,784); ytr = tr.targets
Xte = (te.data.float()/255).view(-1,784); yte = te.targets

class DigitClassifier(nn.Module):
    def __init__(self, act=True):
        super().__init__()
        self.layer1 = nn.Linear(784,128); self.layer2 = nn.Linear(128,10); self.act = act
    def forward(self,x):
        x = x.view(-1,784)
        x = self.layer1(x)
        if self.act: x = torch.relu(x)
        return self.layer2(x)

def evaluate(m):
    m.eval()
    with torch.no_grad():
        lg = m(Xte)
        return F.cross_entropy(lg,yte).item(), (lg.argmax(1)==yte).float().mean().item()*100

CHECK = [0,1,2,3,5,8,12,20,30,50,75,100,150,200,300,450,600,938,1400,1876,2814,3752,4690]

from torchvision import transforms
_train_data = datasets.MNIST('./data', train=True, transform=transforms.ToTensor())

def run(seed=0, epochs=5, use_loader=False, lr=0.01, bs=64, zero_grad=True, init=None, shuffle_labels=False, act=True, snapshots=False, record_every=10, label=''):
    torch.manual_seed(seed)
    m = DigitClassifier(act)
    if init == 'zeros':
        with torch.no_grad():
            for p in m.parameters(): p.zero_()
    elif init is not None:
        with torch.no_grad():
            for p in m.parameters(): p.fill_(init)
    y = ytr.clone()
    if shuffle_labels:
        g = torch.Generator().manual_seed(123); y = y[torch.randperm(len(y), generator=g)]
    opt = torch.optim.SGD(m.parameters(), lr=lr)
    N = len(Xtr); step = 0
    log = []; snaps = {}; epoch_rows = []
    W0 = m.layer1.weight.detach().clone()
    def snapshot():
        l,a = evaluate(m); m.train()
        snaps[step] = dict(test_loss=l,test_acc=a,W1=m.layer1.weight.detach().clone().numpy(),b1=m.layer1.bias.detach().clone().numpy())
    if snapshots and 0 in CHECK: snapshot()
    t0 = time.time()
    run_loss=[]; run_acc=[]
    for ep in range(epochs):
        m.train(); tl=0; tc=0; nb=0
        if use_loader:
            batches = iter(torch.utils.data.DataLoader(_train_data, batch_size=bs, shuffle=True))
        else:
            perm = torch.randperm(N)
            batches = ((Xtr[perm[i:i+bs]], y[perm[i:i+bs]]) for i in range(0,N,bs))
        for xb, yb in batches:
            logits = m(xb); loss = F.cross_entropy(logits,yb)
            if zero_grad: opt.zero_grad()
            loss.backward(); opt.step()
            step += 1; nb += 1
            lv = loss.item(); tl += lv; tc += (logits.argmax(1)==yb).sum().item()
            run_loss.append(lv); run_acc.append((logits.argmax(1)==yb).float().mean().item()*100)
            if step % record_every == 0 or step <= 30:
                k = min(len(run_loss), 50)
                log.append(dict(step=step, loss=float(np.mean(run_loss[-k:])), acc=float(np.mean(run_acc[-k:]))))
            if snapshots and step in CHECK: snapshot()
        tl_avg = tl/nb; tr_acc = tc/N*100
        tel, tea = evaluate(m)
        epoch_rows.append(dict(epoch=ep+1, loss=tl_avg, train_acc=tr_acc, test_acc=tea, test_loss=tel))
        print(f'{label} epoch {ep+1}/{epochs}: loss={tl_avg:.4f}, train_acc={tr_acc:.1f}%, test_acc={tea:.1f}%', flush=True)
    return dict(model=m, log=log, snaps=snaps, epochs=epoch_rows, time=time.time()-t0, W0=W0, steps=step)

if __name__ == '__main__':
    out = {}
    # untrained model facts
    torch.manual_seed(0); m0 = DigitClassifier()
    print('params', sum(p.numel() for p in m0.parameters()))
    l0,a0 = evaluate(m0); print('untrained test loss/acc', l0, a0)
    main = run(seed=0, snapshots=True, use_loader=True, label='main')
    print('time', main['time'])
    torch.save(main['model'].state_dict(), 'main.pt')
    torch.manual_seed(0); torch.save(DigitClassifier().state_dict(),'init.pt')
    import pickle
    pickle.dump(dict(log=main['log'],snaps=main['snaps'],epochs=main['epochs'],time=main['time'],W0=main['W0'].numpy()), open('main.pkl','wb'))
    # experiments
    exps = {}
    for name,kw in dict(
        no_zero_grad=dict(zero_grad=False),
        zeros=dict(init='zeros'),
        constant=dict(init=0.05),
        lr0=dict(lr=0.0),
        shuffled=dict(shuffle_labels=True),
        linear=dict(act=False),
    ).items():
        r = run(label=name, record_every=10, **kw)
        exps[name] = dict(log=r['log'], epochs=r['epochs'], W1=r['model'].layer1.weight.detach().numpy()[:12].copy())
        # snapshot first-layer for symmetry demo
    pickle.dump(exps, open('exps.pkl','wb'))
