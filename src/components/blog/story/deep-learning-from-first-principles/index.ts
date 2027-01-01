// The figures of "Deep Learning from First Principles", by the name the post uses.
// Loaded as one chunk through ./lazy.tsx. The figures that carry real training data
// (Replay.tsx: TrainingReplay; Loop.tsx: LoopLines, ZeroGradCurves, SymmetryDemo; Draw.tsx: DrawDigit)
// are not re-exported here: lazy.tsx loads them straight from their files, as their own chunks.

export { Unfold } from './Opening'
export { ArrowLab, DimSeven } from './Vectors'
export { TemplateLineup, TemplateMatch, AngleLab } from './Templates'
export { TenTemplates, MiniMatmul, ShapeLab, TensorShapes } from './Matrix'
export { LineTry, FoldPlane } from './Bend'
export { ParamCounter, ForwardPass, SevenThroughNet } from './Network'
export { SoftmaxLab, SevenBelief } from './Softmax'
export { LossCurve, SlopeWalk, BackpropChain, BatchNoise, DescentLab } from './Learn'
