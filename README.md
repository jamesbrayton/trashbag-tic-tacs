# trashbag-tic-tacs

A simulation solution to understand how many tic-tacs will fill different sized trash bags without breaking them.

Enter a bag's volume (gallons or liters) and the weight it holds. The page simulates hundreds of bags, reports the mean, median and mode, and plays any run in 3D.

## Run it

Open `index.html` in a browser. There is nothing to install or build. The 3D view loads three.js from jsDelivr, so it needs a connection; the numbers work offline.

Test the model with `node sim.test.js`.

## Host it on GitHub Pages

In the repository settings, open **Pages**, choose **Deploy from a branch**, then pick `main` and `/ (root)`. "Copy link to these results" on the page shares the exact inputs and runs.

## The model

Each run makes a slightly different bag, then adds tic-tacs until it is full or reaches its breaking load.

- **Tic-tac:** 1.9 × 0.8 × 0.5 cm flattened capsule, 0.51 cm³, 0.49 lb by default. A store-bought one is about 0.49 grams, so the unit can be switched.
- **Packing:** tic-tacs fill 66% of the space by default; the rest is air.
- **Stretch:** the plastic stretches in proportion to load, up to 5% in each direction at breaking point.
- **Variation between runs:** set by `SPREAD` in `sim.js`. These values, and the packing and stretch defaults, are estimates rather than measurements.
- **Mode:** when counts are spread too widely to repeat, this is the most common range.

The 3D view draws each result at true scale. It does not simulate collisions.
