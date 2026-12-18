## [0.12.0](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.11.0...v0.12.0) (2026-12-18)

### Features

* **config:** fail fast on invalid env at server startup ([9e0d126](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/9e0d1264e8b8c0b242f7873493f54285dcce6f5b))
* **config:** validate INSTANCE_WARNING_LINK as absolute URL ([00957a1](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/00957a1956f9f7b001f1675d05362f0184a9f736))
* **instance-warning:** resolve visibility at request time ([518c6e5](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/518c6e5f89f76882858f4211b94e7c571beb09e7))

### Bug Fixes

* **config:** treat blank INSTANCE_WARNING_LINK as unset ([b846e58](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/b846e58943c6fe10918b6dcdd12d7029bb15430c))

## [0.11.0](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.10.4...v0.11.0) (2026-12-13)

### Features

* **api:** add health endpoint ([29007e4](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/29007e43223d0606da1b717ab10b66066e22fcca))

## [0.10.4](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.10.3...v0.10.4) (2026-12-12)

### Bug Fixes

* **deps:** update dependency uuid to v14 ([bc977c2](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/bc977c2e88e76f08793b7e26aed792108d7b6d02))

## [0.10.3](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.10.2...v0.10.3) (2026-12-12)

### Bug Fixes

* **deps:** update dependency @gisatcz/ptr-be-core to v60 ([abef349](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/abef3498c7628ee6ed0e36c909cf424a087691dc))

## [0.10.2](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.10.1...v0.10.2) (2026-12-12)

### Bug Fixes

* **deps:** update minor updates ([056c0d3](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/056c0d34e910073383824afdd86890ac6642df3c))
* **test:** load jest-dom matcher types in TS program ([49a5d9a](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/49a5d9ac1d80d4fab88cc08e9576c1f584f19cad))

## [0.10.1](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.10.0...v0.10.1) (2026-12-11)

### Bug Fixes

* **ci:** ignore generated CHANGELOG.md in Prettier ([0f5e83e](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/0f5e83eff25f94f7fed1c50c9b4965cf438a4593))

## [0.10.0](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.9.1...v0.10.0) (2026-12-11)

### Features

* **config:** require and validate FARO_URL at startup ([ba64b0f](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/ba64b0f9edd86a5fce196823665bb4b03db6fd3e))
* **faro:** pass collector URL from server to client ([33491f9](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/33491f9eeaa5cdf79c1b2eb1ad1e819f43d4ac8d))
* **faro:** report client-side failures to the collector ([3d8db5b](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/3d8db5bfd337c5ebde9736e59b6cbcda3cabf2c3))

### Bug Fixes

* **faro:** detect Faro initialization for tile-error fallback ([b2ea331](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/b2ea331f89d7e2e0798366ee9c2c23619fff9ecd))

## [0.9.1](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.9.0...v0.9.1) (2026-09-29)

### Bug Fixes

- accept pre-signed model URLs with query parameters ([1f0cf72](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/1f0cf723bd94e54051247cde7100dae4314f11b6)), closes [WorldCereal/worldcereal-vdm#51](https://github.com/WorldCereal/worldcereal-vdm/issues/51) [Gisat/be-interface-openeo#109](https://github.com/Gisat/be-interface-openeo/issues/109)

## [0.9.0](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.8.0...v0.9.0) (2026-09-21)

### Features

- added carto api key ([c365af0](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/c365af0f0a7ff27d9913b9f69ad79d8727daa625))

### Bug Fixes

- drop unused CARTO_API_KEY from ssr environments ([687dd12](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/687dd123b7d6302e8a81c5be0f0a3f18d1ebcd51))
- render Carto map routes at request time ([2e2fcc5](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/2e2fcc5d5916fa7740b029631d298a209ebfe041))
- use Voyager raster tiles for cartoVoyager layer ([3e51070](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/3e510706d5948bf59f981d2b6cc709fc7680822f))

## [0.8.0](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.7.1...v0.8.0) (2026-09-01)

### Features

- persist instance warning dismissal in session storage ([8dd79fd](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/8dd79fd307951a7bbdd745d5d6d82ba944441362))
- point processing hub UDPs to processinghub-udps tag ([b7e04d9](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/b7e04d949de589eb544da5d1a404e742f1915878)), closes [#252](https://github.com/Gisat/app-esaWorldCerealProcesses/issues/252)

### Bug Fixes

- **ci:** pin conventional-changelog-conventionalcommits to v9 ([d834e2f](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/d834e2fbf93412b903966505be03676ed8a0c751)), closes [semantic-release/release-notes-generator#992](https://github.com/semantic-release/release-notes-generator/issues/992)

## [0.7.1](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.7.0...v0.7.1) (2026-07-22)

## [0.7.0](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.6.1...v0.7.0) (2026-07-22)

## [0.6.1](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.6.0...v0.6.1) (2026-07-09)

## [0.6.0](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.5.0...v0.6.0) (2026-07-09)

## [0.5.0](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.4.7...v0.5.0) (2026-07-01)

## [0.4.7](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.4.6...v0.4.7) (2026-06-17)

### Bug Fixes

- unify seasonWindows date handling for cropland and crop type products ([43cfdb9](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/43cfdb9f75e5f8441efd1c0a78af136b70d2cfdf))

## [0.4.6](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.4.5...v0.4.6) (2026-06-15)

### Bug Fixes

- set majority_vote as default postprocess method and improve kernel size validation ([ff20275](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/ff202752c41ae0edbd78ca9adcacd1ccf0cfb6d9))

## [0.4.5](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.4.4...v0.4.5) (2026-06-15)

### Bug Fixes

- bump sqlite3 to ^6.0.1 to satisfy @gisatcz/ptr-be-core peer dependency ([f3ffe0c](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/f3ffe0ce43a20d59da0c6e46fb8e36b23e3e83b9))

## [0.4.4](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.4.3...v0.4.4) (2026-06-12)

### Bug Fixes

- harden session cookie handling ([1668ab0](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/1668ab08d3003a9fdcd4c96075cb076ae2978a44))

## [0.4.3](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.4.2...v0.4.3) (2026-06-12)

### Bug Fixes

- add ignore-error to Docker GHA cache export ([37bd58a](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/37bd58a4e34c810933a0344c6a600d4519ed6d1e))

## [0.4.2](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.4.1...v0.4.2) (2026-06-12)

### Bug Fixes

- update UDP namespace URLs and misc config fixes ([43da16c](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/43da16cfe2504fa5b19562745725132ab96cb680))

## [0.4.1](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.4.0...v0.4.1) (2026-05-06)

### Bug Fixes

- switch release Docker push from Docker Hub to GHCR ([eacccbe](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/eacccbef409f88a34c39523f3abc2f4223554c42))

## [0.4.0](https://github.com/Gisat/app-esaWorldCerealProcesses/compare/v0.3.0...v0.4.0) (2026-05-06)

### Features

- updated dependencies & resolved duplicate code imports ([57a0db4](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/57a0db4798fa7e506e87b88849b381863fcfb9c2))
- upgrade CI workflows to multi-stage Docker build and semantic-release ([ada1d9a](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/ada1d9a73cfce29a1ae44c00e80df73f53d93463))

### Bug Fixes

- replace next lint with eslint for Next.js 16 compatibility, ignore .next in eslint ([1a35ca2](https://github.com/Gisat/app-esaWorldCerealProcesses/commit/1a35ca2eebedfbdea5b53b736f65c08c9280cb49))
