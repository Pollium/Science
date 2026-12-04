# The question

Do structure classifiers that hold up for bulk fcc near melting keep the hcp layers of a stacking fault distinguishable, without averaging over time or neighbours?

## Why it is open

Of 47 papers that test classifiers above 0.8 Tm, every one scores bulk phases. None reports per-layer accuracy at a stacking fault. The closest work is Lechner and Dellago (2008), who recover the structure by averaging over neighbours, which is exactly what this question rules out because averaging widens the defect it is meant to find.

The novelty agent ran 86 searches over arXiv, ChemRxiv, Crossref, OpenAlex and the open web. New relevant papers stopped appearing after the 60th search, which puts coverage near 93%. Two paywalled papers could not be read in full, so the dossier names them for you to check.

## What would answer it

Per-layer accuracy of each classifier on an intrinsic fault, at temperatures up to 0.95 Tm, from single snapshots, with ground truth that does not come from any classifier.
