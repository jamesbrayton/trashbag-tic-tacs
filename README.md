# trashbag-tic-tacs

A simulation solution to understand how many tic-tacs will fill different sized trash bags without breaking them.

Enter a bag's volume (gallons or liters) and the weight it holds. The page simulates hundreds of bags, reports the mean, median and mode, and plays any run in 3D.

## Run it

Open `index.html` in a browser. There is nothing to install or build. The 3D view and the fonts load from jsDelivr, so they need a connection; the numbers work offline.

Test the model and the cost maths with `node sim.test.js`.

## Host it on GitHub Pages

In the repository settings, open **Pages**, choose **Deploy from a branch**, then pick `main` and `/ (root)`. "Copy link to these results" on the page shares the exact inputs and runs.

## Cost

The page reports what one bag of tic-tacs costs: tic-tacs held times the tic-tac price, plus one bag. It shows this for the mean, median and mode (a range) and for the run being viewed, with tic-tac and bag cost split. Tax is not included.

Both prices can be changed. Enter the price of a package and how many are in it (use 1 for a single tic-tac or bag); the page shows the unit price. Prices are part of the shared link. Older links without them use the defaults.

The default bag price is for a 13 gallon bag; the page says so when you simulate another size.

Default prices live in `prices.js`. The page links to the source only while the numbers are unchanged. Both were read from target.com on 2026-12-17, with no store selected, so they are national online prices, not Littleton-specific, and exclude tax. Target prices can differ by store and over time.

| Item | Price | Count | Source |
| --- | --- | --- | --- |
| Tic Tac Freshmint, 1.7 oz single pack | $2.99 | 100 (listed as package quantity; 1.7 oz at 0.49 g each is about 98) | [Target](https://www.target.com/p/tic-tac-single-freshmint-100ct-1-7oz/-/A-92071059) |
| Glad ForceFlex Drawstring Fragrance Free, 13 gal | $19.79 | 100 bags (listed) | [Target](https://www.target.com/p/glad-forceflex-drawstring-fragrance-free-trash-bags-13-gallon-100ct/-/A-89977321) |

## The model

Each run makes a slightly different bag, then adds tic-tacs until it is full or reaches its breaking load.

- **Tic-tac:** 1.9 × 0.8 × 0.5 cm flattened capsule, 0.51 cm³, 0.49 grams.
- **Packing:** tic-tacs fill 66% of the space by default; the rest is air.
- **Stretch:** the plastic stretches in proportion to load, reaching 5% in each direction at breaking point by default (adjustable from 0 to 30%).
- **Variation between runs:** set by `SPREAD` in `sim.js`. These values, and the packing and stretch defaults, are estimates rather than measurements.
- **Mode:** when counts are spread too widely to repeat, this is the most common range.

The 3D view draws each result at true scale. It does not simulate collisions.
