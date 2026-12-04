# Plan v2

The paper first measures the failure and then fixes it, so the new classifier is judged on the same slabs as the old ones.

Cu with the Mishin EAM potential, an intrinsic stacking fault at the centre of a 40 nm slab, periodic in the fault plane. Eight temperatures from 300 K to 0.95 Tm, 400 snapshots each, separated by more than the decorrelation time of the layer positions.

Ground truth comes from the 0 K fault position, tracked through each run by the centre of mass of every (111) layer, so no classifier decides what the right answer is.

The classifiers under test are PTM, adaptive CNA, conventional CNA and the bond-angle method, all from OVITO 3.12 with default parameters, and the joint-template classifier in `analysis/joint_ptm.py`.

Reviewer 2 asked for a second metal. Al goes into the main text because its narrower fault puts the second shell closer to the cutoff, and Ni goes into the supplement.
