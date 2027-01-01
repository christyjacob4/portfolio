# Every measured number and curve in the "Regularization & Stability" post comes from this script.
# Run: python train_reg.py <mnist_dir> <out.json>   (needs torch, torchvision, numpy; about 5 minutes on a laptop CPU)
#
# Setting: the network of the first post (784 inputs, 128 hidden ReLU units, 10 outputs, 101,770 numbers),
# trained on the FIRST 1,000 MNIST training digits (to make memorising easy) and tested on all 10,000 test digits.
# Optimiser: AdamW, learning rate 0.001, batch 64, 100 epochs (1,600 steps), 5 seeds, unless stated.
import json, sys, time
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F
from torchvision import datasets

torch.set_num_threads(4)
root, out_path = sys.argv[1], sys.argv[2]
tr = datasets.MNIST(root, train=True); te = datasets.MNIST(root, train=False)
Xtr = (tr.data.float() / 255).view(-1, 784); ytr = tr.targets
Xte = (te.data.float() / 255).view(-1, 784); yte = te.targets
N = 1000
X, Y = Xtr[:N], ytr[:N]
SEEDS = [0, 1, 2, 3, 4]
EPOCHS = 100
R = lambda x, n=4: round(float(x), n)


class Net(nn.Module):
    def __init__(s, p=0.0, pin=0.0):
        super().__init__()
        s.d0 = nn.Dropout(pin); s.l1 = nn.Linear(784, 128); s.drop = nn.Dropout(p); s.l2 = nn.Linear(128, 10)
    def hidden(s, x): return torch.relu(s.l1(s.d0(x)))
    def forward(s, x): return s.l2(s.drop(s.hidden(x)))


def ev(m, X_, y_):
    m.eval()
    with torch.no_grad():
        lg = m(X_)
        return F.cross_entropy(lg, y_).item(), (lg.argmax(1) == y_).float().mean().item() * 100


def fit(seed, wd=0.0, p=0.0, pin=0.0, epochs=EPOCHS, labels=None, lr=1e-3, bs=64):
    y = Y if labels is None else labels
    torch.manual_seed(seed)
    m = Net(p, pin)
    o = torch.optim.AdamW(m.parameters(), lr=lr, weight_decay=wd)
    g = torch.Generator().manual_seed(seed + 100)
    rows = []
    for ep in range(epochs):
        m.train()
        perm = torch.randperm(N, generator=g)
        for i in range(0, N, bs):
            idx = perm[i:i + bs]
            loss = F.cross_entropy(m(X[idx]), y[idx]); o.zero_grad(); loss.backward(); o.step()
        a = ev(m, X, y); b = ev(m, Xte, yte)
        rows.append([a[0], a[1], b[0], b[1], m.l1.weight.norm().item()])
    return np.array(rows), m


CONFIGS = {
    'none': dict(),
    'decay': dict(wd=1.0),
    'dropout': dict(p=0.5),
    'dropin': dict(p=0.5, pin=0.2),
    'both': dict(p=0.5, wd=1.0),
}
res = {'meta': dict(n_train=N, epochs=EPOCHS, seeds=len(SEEDS), lr=1e-3, batch=64, params=784 * 128 + 128 + 128 * 10 + 10)}

# ---- E1: curves per configuration (mean and sd over seeds) ------------------------------------
t0 = time.time()
nets = {}
res['curves'] = {}
for name, kw in CONFIGS.items():
    runs = []
    for s in SEEDS:
        rows, m = fit(s, **kw)
        runs.append(rows)
        if s == 0: nets[name] = m
    A = np.stack(runs)  # seeds x epochs x 5
    res['curves'][name] = dict(
        mean=[[R(v) for v in row] for row in A.mean(0)],
        sd=[[R(v) for v in row] for row in A.std(0)],
        final=dict(train_acc=R(A[:, -1, 1].mean(), 2), test_acc=R(A[:, -1, 3].mean(), 2), test_acc_sd=R(A[:, -1, 3].std(), 2),
                   train_loss=R(A[:, -1, 0].mean()), test_loss=R(A[:, -1, 2].mean()),
                   best_test_loss=R(A[:, :, 2].mean(0).min()), best_epoch=int(A[:, :, 2].mean(0).argmin()) + 1),
    )
    f = res['curves'][name]['final']
    print(name, f, f'{time.time()-t0:.0f}s', flush=True)

# ---- E2: shuffled labels ----------------------------------------------------------------------
g = torch.Generator().manual_seed(7)
shuf = Y[torch.randperm(N, generator=g)]
runs = [fit(s, labels=shuf, epochs=300)[0] for s in SEEDS[:3]]
A = np.stack(runs)
res['shuffled'] = dict(epochs=300, train_acc=[R(v, 2) for v in A[:, :, 1].mean(0)], test_acc=[R(v, 2) for v in A[:, :, 3].mean(0)],
                       train_loss=[R(v) for v in A[:, :, 0].mean(0)])
print('shuffled final train/test', res['shuffled']['train_acc'][-1], res['shuffled']['test_acc'][-1], flush=True)
# same number of epochs with the true labels, for the same comparison
runs = [fit(s, epochs=300)[0] for s in SEEDS[:3]]
A = np.stack(runs)
res['true300'] = dict(train_acc=[R(v, 2) for v in A[:, :, 1].mean(0)], test_acc=[R(v, 2) for v in A[:, :, 3].mean(0)])

# ---- E3: first-layer weights --------------------------------------------------------------------
never = int(((X.max(0).values) == 0).sum())
res['never_lit_pixels'] = never
W_none = nets['none'].l1.weight.detach().numpy(); W_decay = nets['decay'].l1.weight.detach().numpy()
W_init = Net(); torch.manual_seed(0); W_init = Net().l1.weight.detach().numpy()
UNITS = [0, 1, 2, 3, 4, 5]
scale = float(max(np.abs(W_none[UNITS]).max(), np.abs(W_decay[UNITS]).max()))
def q(w): return [int(round(v / scale * 127)) for v in w.reshape(-1)]
res['weights'] = dict(units=UNITS, scale=R(scale),
                      none=[q(W_none[u]) for u in UNITS], decay=[q(W_decay[u]) for u in UNITS], init=[q(W_init[u]) for u in UNITS])
lim = 0.3; bins = np.linspace(-lim, lim, 61)
res['hist'] = dict(lim=lim, bins=60,
                   init=np.histogram(np.clip(W_init, -lim, lim), bins)[0].tolist(),
                   none=np.histogram(np.clip(W_none, -lim, lim), bins)[0].tolist(),
                   decay=np.histogram(np.clip(W_decay, -lim, lim), bins)[0].tolist())
# weights on never-lit pixels: how big are they after training?
mask = (X.max(0).values == 0).numpy()
res['never_lit_norm'] = dict(init=R(np.sqrt((W_init[:, mask] ** 2).mean()), 5), none=R(np.sqrt((W_none[:, mask] ** 2).mean()), 5),
                             decay=R(np.sqrt((W_decay[:, mask] ** 2).mean()), 5))
res['rms_all'] = dict(init=R(np.sqrt((W_init ** 2).mean()), 5), none=R(np.sqrt((W_none ** 2).mean()), 5), decay=R(np.sqrt((W_decay ** 2).mean()), 5))
print('never lit', never, res['never_lit_norm'], res['rms_all'], flush=True)

# ---- E4: knocking units out ---------------------------------------------------------------------
def knock(m, ks, draws=40, rescale=True, seed=0):
    m.eval(); r = np.random.RandomState(seed)
    with torch.no_grad():
        H = m.hidden(Xte); outs = []
        for k in ks:
            accs = []
            for _ in range(draws):
                keep = np.ones(128, dtype=np.float32); keep[r.choice(128, k, replace=False)] = 0
                h = H * torch.from_numpy(keep) * (128 / (128 - k) if rescale else 1.0)
                accs.append((m.l2(h).argmax(1) == yte).float().mean().item() * 100)
            outs.append(R(np.mean(accs), 2))
    return outs
KS = list(range(0, 113, 8))
res['knock'] = dict(ks=KS, rescaled={n: knock(nets[n], KS) for n in ['none', 'dropout', 'decay']},
                    raw={n: knock(nets[n], KS, rescale=False) for n in ['none', 'dropout']})
print('knock', res['knock']['rescaled'], flush=True)

# ---- the running example: test image 34 (a 7) through the two networks -----------------------------
IDX = 34
res['seven'] = dict(index=IDX, label=int(yte[IDX]), pixels=''.join('%02x' % int(v) for v in te.data[IDX].view(-1).tolist()))
res['nets7'] = {}
for n in ['none', 'dropout']:
    m = nets[n]; m.eval()
    with torch.no_grad():
        a = m.hidden(Xte[IDX:IDX + 1])[0]
        logits = m.l2(a)
    res['nets7'][n] = dict(acts=[R(v, 3) for v in a.tolist()], W2=[[R(v, 3) for v in row] for row in m.l2.weight.tolist()],
                           b2=[R(v, 3) for v in m.l2.bias.tolist()], logits=[R(v, 3) for v in logits.tolist()])
print('seven label', int(yte[IDX]), 'logits none', res['nets7']['none']['logits'], flush=True)

# ---- E5: deep networks: 20 layers of 64 units ----------------------------------------------------
class Deep(nn.Module):
    def __init__(s, kind, L=20, d=64, init='default'):
        super().__init__(); s.kind = kind
        s.inp = nn.Linear(784, d); s.layers = nn.ModuleList([nn.Linear(d, d) for _ in range(L)]); s.out = nn.Linear(d, 10)
        s.norms = nn.ModuleList([nn.LayerNorm(d, elementwise_affine=False) for _ in range(L)])
        if init == 'he':
            for l in list(s.layers) + [s.inp]:
                nn.init.kaiming_normal_(l.weight, nonlinearity='relu'); nn.init.zeros_(l.bias)
    def forward(s, x):
        h = s.inp(x)
        for k, l in enumerate(s.layers):
            if s.kind == 'sigmoid': h = l(torch.sigmoid(h))
            elif s.kind in ('plain', 'plain_he'): h = l(torch.relu(h))
            elif s.kind == 'res': h = h + l(torch.relu(h))
            elif s.kind == 'resnorm': h = h + l(torch.relu(s.norms[k](h)))
        return s.out(torch.sigmoid(h) if s.kind == 'sigmoid' else torch.relu(h))

DEEP = ['sigmoid', 'plain', 'plain_he', 'res', 'resnorm']
res['deep'] = {}
for kind in DEEP:
    init = 'he' if kind == 'plain_he' else 'default'
    # gradient size in every layer, at the start, averaged over 5 seeds (batch of 256 training digits)
    gn = []
    for s in range(5):
        torch.manual_seed(s); m = Deep(kind, init=init)
        idx = torch.randperm(60000)[:256]
        loss = F.cross_entropy(m(Xtr[idx]), ytr[idx]); loss.backward()
        gn.append([l.weight.grad.norm().item() for l in m.layers])
    gn = np.array(gn)
    # training: Adam 0.001, 3 epochs, 5 seeds would be slow; use 3 seeds
    curves = []; accs = []
    for s in range(3):
        torch.manual_seed(s); m = Deep(kind, init=init)
        o = torch.optim.Adam(m.parameters(), lr=1e-3)
        log = []; acc = []
        for ep in range(3):
            perm = torch.randperm(60000)
            for i in range(0, 60000, 64):
                idx = perm[i:i + 64]
                loss = F.cross_entropy(m(Xtr[idx]), ytr[idx]); o.zero_grad(); loss.backward(); o.step()
                log.append(loss.item())
            with torch.no_grad(): acc.append((m(Xte).argmax(1) == yte).float().mean().item() * 100)
        L = np.array(log); k = 25
        curves.append([L[i:i + k].mean() for i in range(0, len(L) - k + 1, k)])
        accs.append(acc)
    curves = np.array(curves).mean(0)
    res['deep'][kind] = dict(grad_by_layer=[float('%.4g' % v) for v in gn.mean(0)], loss=[R(v) for v in curves], test_acc=[R(v, 2) for v in np.array(accs).mean(0)])
    print(kind, 'loss end', curves[-1], 'acc', np.array(accs).mean(0), flush=True)

# ---- E6: the ladder: full MNIST, 5 epochs, batch 64, three seeds -----------------------------------
class Plain(nn.Module):
    def __init__(s): super().__init__(); s.l1 = nn.Linear(784, 128); s.l2 = nn.Linear(128, 10)
    def forward(s, x): return s.l2(torch.relu(s.l1(x)))
class BlockNet(nn.Module):  # the network of the post: two pre-norm residual blocks
    def __init__(s):
        super().__init__()
        s.inp = nn.Linear(784, 128)
        s.n1 = nn.LayerNorm(128); s.f1 = nn.Linear(128, 128); s.d1 = nn.Dropout(0.1)
        s.n2 = nn.LayerNorm(128); s.f2 = nn.Linear(128, 128); s.d2 = nn.Dropout(0.1)
        s.out = nn.Linear(128, 10)
    def forward(s, x):
        x = torch.relu(s.inp(x))
        r = x; x = s.d1(torch.relu(s.f1(s.n1(x)))); x = x + r
        r = x; x = s.d2(torch.relu(s.f2(s.n2(x)))); x = x + r
        return s.out(x)
def ladder(make, opt, sched=False, seeds=(0, 1, 2), epochs=5, bs=64):
    accs = []
    for s in seeds:
        torch.manual_seed(s); m = make(); o = opt(m)
        steps = epochs * ((60000 + bs - 1) // bs)
        sc = torch.optim.lr_scheduler.CosineAnnealingLR(o, T_max=steps) if sched else None
        for ep in range(epochs):
            m.train(); perm = torch.randperm(60000)
            for i in range(0, 60000, bs):
                idx = perm[i:i + bs]
                loss = F.cross_entropy(m(Xtr[idx]), ytr[idx]); o.zero_grad(); loss.backward(); o.step()
                if sc: sc.step()
        m.eval()
        with torch.no_grad(): accs.append((m(Xte).argmax(1) == yte).float().mean().item() * 100)
    return dict(mean=R(np.mean(accs), 2), sd=R(np.std(accs), 2), runs=[R(a, 2) for a in accs])
res['ladder'] = {
    'sgd': ladder(Plain, lambda m: torch.optim.SGD(m.parameters(), lr=0.01)),
    'adam': ladder(Plain, lambda m: torch.optim.Adam(m.parameters(), lr=1e-3)),
    'adamw': ladder(Plain, lambda m: torch.optim.AdamW(m.parameters(), lr=1e-3, weight_decay=0.01)),
    'cosine': ladder(Plain, lambda m: torch.optim.AdamW(m.parameters(), lr=1e-3, weight_decay=0.01), sched=True),
    'block': ladder(BlockNet, lambda m: torch.optim.AdamW(m.parameters(), lr=1e-3, weight_decay=0.01), sched=True),
}
print('ladder', {k: v['mean'] for k, v in res['ladder'].items()}, flush=True)

json.dump(res, open(out_path, 'w'))
print('done', f'{time.time()-t0:.0f}s')
