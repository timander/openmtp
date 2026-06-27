# Domain Seam Contract (v1)

Scope: current, minimal seam map for safe refactoring and CLI extraction.

## Primary seam

`UI (containers/HomePage/FileExplorer)` -> `FileExplorerController` -> `FileExplorerRepository` -> `DataSources`.

## Contract shape

### Controller/Repository boundary

- Calls pass a parameter object (named args style).
- Standard response envelope across most operations:
  - `{ data, error, stderr }`
- Errors are normalized by `processLocalBuffer` / `processMtpBuffer` before user-facing behavior.

Key refs:
- `app/data/file-explorer/controllers/FileExplorerController.js`
- `app/data/file-explorer/repositories/FileExplorerRepository.js`
- `app/helpers/processBufferOutput.js`

### Repository/DataSource boundary

- Routing by `deviceType` and persisted `mtpMode` (`legacy` or `kalam`).
- Data source variants:
  - local filesystem
  - legacy `mtp-cli`
  - Kalam FFI

Key refs:
- `app/data/file-explorer/data-sources/FileExplorerLocalDataSource.js`
- `app/data/file-explorer/data-sources/FileExplorerLegacyDataSource.js`
- `app/data/file-explorer/data-sources/FileExplorerKalamDataSource.js`

## Compatibility strategy

Before moving logic for CLI extraction:
1. lock envelope/behavior with characterization tests,
2. keep same result shapes through adapters,
3. only then separate UI orchestration from transfer core.
