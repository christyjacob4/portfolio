# Trains the digit classifier of "Deep Learning from First Principles" (784-128-10, batch 64,
# 5 epochs, seed 0, DataLoader shuffle) with different optimizers, from the same starting
# weights, and records what the figures of "Optimizers" need. Run: python train_optimizers.py
import json, math, sys, time
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F
from torchvision import datasets, transforms

torch.set_num_threads(4)
tf = transforms.ToTensor()
train_data = datasets.MNIST('./data', train=True, download=True, transform=tf)
test_data = datasets.MNIST('./data', train=False, transform=tf)
Xte = torch.stack([test_data[i][0] for i in range(len(test_data))]).view(-1, 784)
yte = test_data.targets
Xtr_all = train_data.data.float().div(255).view(-1, 784)
ON_FRAC = (Xtr_all > 0).float().mean(0).numpy()  # per pixel: fraction of training images where it is not 0

class DigitClassifier(nn.Module):
    def __init__(self):
        super().__init__()
        self.layer1 = nn.Linear(784, 128); self.layer2 = nn.Linear(128, 10)
    def forward(self, x):
        x = x.view(-1, 784)
        return self.layer2(torch.relu(self.layer1(x)))

def evaluate(m):
    m.eval()
    with torch.no_grad():
        lg = m(Xte)
        r = (F.cross_entropy(lg, yte).item(), (lg.argmax(1) == yte).float().mean().item() * 100)
    m.train(); return r

def run(name, make_opt, seed=0, epochs=5, sched=None, probe=False, every=25, verbose=True):
    torch.manual_seed(seed)
    model = DigitClassifier()
    loader = torch.utils.data.DataLoader(train_data, batch_size=64, shuffle=True)
    opt = make_opt(model)
    sch = sched(opt, epochs * len(loader)) if sched else None
    step = 0; losses = []; curve = []; lrs = []
    probe_steps = 200
    gsum = torch.zeros(784); dsum = torch.zeros(784); nz = torch.zeros(784)
    gl = [0., 0.]; dl = [0., 0.]
    t0 = time.time()
    for ep in range(epochs):
        model.train(); tl = 0; tc = 0
        for xb, yb in loader:
            w_before = [p.detach().clone() for p in model.parameters()] if (probe and step < probe_steps) else None
            logits = model(xb); loss = F.cross_entropy(logits, yb)
            opt.zero_grad(); loss.backward()
            if probe and step < probe_steps:
                g1 = model.layer1.weight.grad.abs().mean(0)  # mean over 128 hidden units -> per pixel
                gsum += g1; nz += (model.layer1.weight.grad.abs().sum(0) > 0).float()
                gl[0] += model.layer1.weight.grad.abs().mean().item(); gl[1] += model.layer2.weight.grad.abs().mean().item()
            opt.step()
            if sch: sch.step()
            if probe and step < probe_steps:
                dsum += (model.layer1.weight.detach() - w_before[0]).abs().mean(0)
                dl[0] += (model.layer1.weight.detach() - w_before[0]).abs().mean().item()
                dl[1] += (model.layer2.weight.detach() - w_before[2]).abs().mean().item()
            step += 1
            lv = loss.item(); losses.append(lv); tl += lv; tc += (logits.argmax(1) == yb).sum().item()
            lrs.append(opt.param_groups[0]['lr'])
            if step % every == 0 or step in (1, 2, 3, 5, 10, 15):
                tel, tea = evaluate(model)
                curve.append([step, round(float(np.mean(losses[-50:])), 4), round(tel, 4), round(tea, 2)])
        tel, tea = evaluate(model)
        if verbose: print(f'{name} seed{seed} epoch {ep+1}: loss={tl/len(loader):.4f} train_acc={tc/60000*100:.1f}% test_acc={tea:.1f}%', flush=True)
    out = dict(name=name, seed=seed, final_test_acc=round(tea, 2), final_test_loss=round(tel, 4), curve=curve, time=round(time.time() - t0, 1),
               lr_first=lrs[0], lr_last=lrs[-1], max_batch_loss=max(losses), nan=bool(any(math.isnan(l) for l in losses)))
    if probe:
        out['probe'] = dict(steps=probe_steps, mean_abs_grad=(gsum / probe_steps).tolist(), mean_abs_step=(dsum / probe_steps).tolist(),
                            frac_steps_nonzero_grad=(nz / probe_steps).tolist(), layer_grad=[x / probe_steps for x in gl], layer_step=[x / probe_steps for x in dl])
    return out, losses

SGD = lambda lr: (lambda m: torch.optim.SGD(m.parameters(), lr=lr))
MOM = lambda lr, b=0.9: (lambda m: torch.optim.SGD(m.parameters(), lr=lr, momentum=b))
ADAM = lambda lr: (lambda m: torch.optim.Adam(m.parameters(), lr=lr))
ADAMW = lambda lr, wd=0.01: (lambda m: torch.optim.AdamW(m.parameters(), lr=lr, weight_decay=wd))
COS = lambda opt, T: torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=T)
def WARMCOS(warm):
    def f(opt, T):
        return torch.optim.lr_scheduler.LambdaLR(opt, lambda s: (s + 1) / warm if s < warm else 0.5 * (1 + math.cos(math.pi * (s - warm) / (T - warm))))
    return f

if __name__ == '__main__':
    which = sys.argv[1] if len(sys.argv) > 1 else 'main'
    res = {}
    if which == 'main':
        for seed in (0, 1, 2):
            for name, mk, sc in [('sgd', SGD(0.01), None), ('momentum', MOM(0.01), None), ('adam', ADAM(0.001), None),
                                 ('adamw', ADAMW(0.001), None), ('adamw_cosine', ADAMW(0.001), COS)]:
                o, _ = run(name, mk, seed=seed, sched=sc, probe=(seed == 0 and name in ('sgd', 'adam')))
                res[f'{name}_{seed}'] = o
    elif which == 'extra':
        for lr in (0.003, 0.01, 0.03, 0.1):
            o, _ = run(f'adam_lr{lr}', ADAM(lr), every=10); res[f'adam_lr{lr}'] = o
            o, _ = run(f'adam_lr{lr}_warm', ADAM(lr), sched=lambda opt, T: torch.optim.lr_scheduler.LambdaLR(opt, lambda s: min(1.0, (s + 1) / 300)), every=10); res[f'adam_lr{lr}_warm'] = o
        for lr in (0.003, 0.01):
            o, _ = run(f'adamw_lr{lr}_cos', ADAMW(lr), sched=COS, every=10); res[f'adamw_lr{lr}_cos'] = o
            o, _ = run(f'adamw_lr{lr}_warmcos', ADAMW(lr), sched=WARMCOS(200), every=10); res[f'adamw_lr{lr}_warmcos'] = o
        o, _ = run('adamw_lr0.001_warmcos', ADAMW(0.001), sched=WARMCOS(200), every=10); res['adamw_lr0.001_warmcos'] = o
        for lr in (0.1, 0.5):
            o, _ = run(f'sgd_lr{lr}', SGD(lr)); res[f'sgd_lr{lr}'] = o
    elif which == 'sweep':
        grids = {'sgd': (SGD, [0.003, 0.01, 0.03, 0.1, 0.3, 1.0]), 'momentum': (MOM, [0.001, 0.003, 0.01, 0.03, 0.1, 0.3]),
                 'adam': (ADAM, [0.0001, 0.0003, 0.001, 0.003, 0.01, 0.03, 0.1])}
        for fam, (mk, lrs) in grids.items():
            for lr in lrs:
                accs = []
                for seed in (0, 1, 2):
                    o, _ = run(f'{fam}_{lr}', mk(lr), seed=seed, verbose=False, every=5000); accs.append(o['final_test_acc'])
                res[f'{fam}_{lr}'] = accs; print(fam, lr, accs, flush=True)
    elif which == 'sched':
        for seed in (1, 2):
            for name, mk, sc in [('adamw_lr0.01', ADAMW(0.01), None), ('adamw_lr0.01_cos', ADAMW(0.01), COS), ('adamw_lr0.01_warmcos', ADAMW(0.01), WARMCOS(200)),
                                 ('adamw_lr0.003', ADAMW(0.003), None), ('adamw_lr0.003_cos', ADAMW(0.003), COS)]:
                o, _ = run(name, mk, seed=seed, sched=sc, every=10); res[f'{name}_{seed}'] = o
        for name, mk, sc in [('adamw_lr0.003', ADAMW(0.003), None), ('adamw_lr0.01', ADAMW(0.01), None)]:
            o, _ = run(name, mk, seed=0, sched=sc, every=10); res[f'{name}_0'] = o
        first = {}
        for name, mk, sc in [('adam_lr0.1', ADAM(0.1), None), ('adam_lr0.1_warm', ADAM(0.1), lambda opt, T: torch.optim.lr_scheduler.LambdaLR(opt, lambda s: min(1.0, (s + 1) / 300))),
                             ('adam_lr0.03', ADAM(0.03), None), ('adam_lr0.03_warm', ADAM(0.03), lambda opt, T: torch.optim.lr_scheduler.LambdaLR(opt, lambda s: min(1.0, (s + 1) / 300)))]:
            o, l = run(name, mk, epochs=1, sched=sc, verbose=False); first[name] = [round(x, 3) for x in l[:400]]
        res['first400'] = first
    json.dump(res, open(f'runs_{which}.json', 'w'))
    print('done')
