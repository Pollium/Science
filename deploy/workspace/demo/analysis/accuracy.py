import numpy as np
import pandas as pd
from ovito.io import import_file
from ovito.modifiers import AcklandJonesModifier, CommonNeighborAnalysisModifier, PolyhedralTemplateMatchingModifier

CLASSIFIERS = {
    'ptm': PolyhedralTemplateMatchingModifier,
    'a-cna': lambda: CommonNeighborAnalysisModifier(mode=CommonNeighborAnalysisModifier.Mode.AdaptiveCutoff),
    'cna': lambda: CommonNeighborAnalysisModifier(mode=CommonNeighborAnalysisModifier.Mode.FixedCutoff),
    'baa': AcklandJonesModifier,
}
HCP = 2
BOOTSTRAP_DRAWS = 2000
CONFIDENCE = (2.5, 97.5)


def layer_accuracy(path, fault_layers, classifier):
    pipeline = import_file(path)
    pipeline.modifiers.append(CLASSIFIERS[classifier]())
    hits = []
    for frame in range(pipeline.source.num_frames):
        data = pipeline.compute(frame)
        layer = np.asarray(data.particles['Layer'])
        structure = np.asarray(data.particles['Structure Type'])
        in_fault = np.isin(layer, fault_layers)
        hits.append(np.mean(structure[in_fault] == HCP))
    return np.asarray(hits)


def bootstrap(values, seed=0):
    generator = np.random.default_rng(seed)
    draws = generator.choice(values, size=(BOOTSTRAP_DRAWS, values.size)).mean(axis=1)
    return np.percentile(draws, CONFIDENCE)


def table(runs):
    rows = []
    for run in runs:
        for classifier in CLASSIFIERS:
            hits = layer_accuracy(run['path'], run['fault_layers'], classifier)
            low, high = bootstrap(hits)
            rows.append({'t_over_tm': run['t_over_tm'], 'classifier': classifier, 'accuracy': hits.mean(), 'low': low, 'high': high})
    return pd.DataFrame(rows)
