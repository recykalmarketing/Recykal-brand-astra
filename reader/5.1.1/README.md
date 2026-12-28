The text reader for Brand QC: it reads the words in pictures, in the visitor's browser.
Copied unchanged from the npm registry, so the check doesn't depend on another website:
- tesseract.js 5.1.1: tesseract.min.js, worker.min.js (Apache-2.0)
- tesseract.js-core 5.1.1: tesseract-core-lstm.wasm.js, tesseract-core-simd-lstm.wasm.js (Apache-2.0)
- @tesseract.js-data/eng 1.0.0: 4.0.0_best_int/eng.traineddata.gz (npm package marked MIT)
For a new version, make a new folder with its number and change READER in src/check.js.
