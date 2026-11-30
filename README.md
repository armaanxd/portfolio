# Portfolio

Armaan Singh's portfolio: an ML engineer who builds models, then tests where they break.

**Live:** https://armaansingh.pages.dev

- **QuestFit:** a fitness RPG for Android, shipped as a signed APK.
- **Deepfake detector:** a fine-tuned CNN against a frozen CLIP probe, trained on one generator and tested on eight. The [write-up](https://armaansingh.pages.dev/deepfake.html) covers the results, the file-format shortcut, and where both models fail.

Hand-built static HTML, CSS and JS on the [scroll-craft](https://github.com/nateherk) engine. Chart numbers are generated from the detector's result CSVs (`tools/build-data.mjs`) and checked by `tests/`.
