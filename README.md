# Wrap Right (AppADay 218)

Live: https://augustineiacopelli.github.io/appaday-218-wrap-right/

Wrap Right tells you how much wrapping paper a gift needs, shows you how to fold it, and plans your cuts from the roll and scraps you already have. It is one self-contained HTML file with no build step. Category: Utility.

## What it does

The Measure tab takes a box, a flat or soft item, a tube, a ball, or an awkward item, in inches or centimeters, plus your roll width. It gives the cut size (rounded up to the next 1/4 in or 0.5 cm), which way it runs on the roll, which face of the box goes down, and a scale drawing with cut and fold lines. The Fold guide tab animates five styles (standard, diagonal, tube, pillow, gather) step by step, with numbered frames you can print. The Roll and scraps tab keeps your roll, your leftover pieces and a gift list, then plans the cuts, uses scraps first, and can apply the plan to the roll with one level of undo.

## The cut formulas

All math is in inches and converted at the edges. For a box the sheet is around x along. Around is 2(a + b) + seam overlap, where a and b are the two sides of the box cross section. Along is the box length plus the shorter of a and b plus a margin at each end. The app tries all three box axes as the length and keeps the smallest sheet that fits your roll. A tube uses pi x diameter + overlap by length + diameter + end margins. A soft flat item uses 2(width + thickness) + overlap by length + 2 x thickness + 3 in. A ball uses a square of pi x diameter + 2 in. Defaults are 1 in overlap and 1/2 in at each end, and both can be changed in Settings.

## Does diagonal wrapping save paper?

No. With both methods cut tight, a standard sheet is 2(W + H) x (L + H) and a diagonal square has side (L + W + 2H) / sqrt(2). The diagonal sheet minus the standard sheet is exactly (L - W)^2 / 2, which is never negative. A box with a square base ties. A 20 x 10 x 4 in box needs 672 sq in standard and 722 sq in diagonal. The diagonal sheet is also wider: a 6 in cube needs 16.97 in square against 12 x 12. The viral claims compare diagonal against a sloppy oversized rectangle. The app always computes both, tags the cheaper one, and recommends diagonal for looks, flat near-square boxes, or when a square scrap is what you have.

## Roll and scrap planning

The planner is a good plan, not a guaranteed best one. Gifts are sorted by area. Each goes into the smallest scrap that holds it (either way round), and the scrap is split into up to two leftover pieces. The rest go on the roll in shelves, first fit by decreasing length, with the longer side across the roll when it fits. Leftover strips at least as big as your minimum keepable scrap (default 6 x 6 in) become new scraps. Gifts wider than the roll in both directions are listed as not fitting. Applying a plan deducts the roll, swaps the scraps, and marks the gifts cut. Undo restores the previous state once.

## Claude helper (optional)

Awkward items can use Claude to estimate a bounding box and suggest a way to wrap: box, diagonal, tube, pillow, gather, a bag, or box it first. It only appears when you have added a key in Settings. Claude only estimates sizes; every cut size is computed by the app, so measure to confirm. Your photo is resized on your device and sent only to Anthropic with your own key. Nothing else leaves your device.

## Privacy

Your roll, scraps, gift list and settings are stored in this browser under appaday-218-wrapright. Settings has backup (download JSON), restore (validated), and reset.

## Tests

`node test.js` reads index.html next to it, runs the WRAP core in a Node sandbox, and checks the diagonal identity, cut sizes, rounding, unit round trips, the packing plan, and the AI reply validator.
