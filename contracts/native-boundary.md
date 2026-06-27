# Native Boundary Contract (v1)

Scope: the current native interfaces OpenMTP depends on.

## Boundary A: Kalam FFI

JavaScript wrapper:
- `ffi/kalam/src/Kalam.js`

Native implementation:
- `ffi/kalam/native/kalam.go`
- `ffi/kalam/native/structs.go`

Contract principle:
- JS layer expects structured `{ data, error, stderr }` style responses from wrapped calls.
- Error type mapping and user-visible behavior relies on stable error identifiers (`MTP_ERROR` mapping path).

## Boundary B: Legacy mtp-cli shell path

Consumer:
- `app/data/file-explorer/data-sources/FileExplorerLegacyDataSource.js`

Contract principle:
- command execution output is parsed and normalized into response envelope.
- transfer/list/delete/rename/mkdir behavior depends on exact CLI output conventions.

## Boundary C: USB detection runtime

Source:
- `usb-detection` integration in `app/main.dev.js`

Contract principle:
- emits attach/detach events forwarded to renderer via IPC (`IpcEvents.USB_HOTPLUG`).

## Compatibility strategy

For runtime upgrades (Node/Electron/native deps):
1. retain boundary behavior contract via tests,
2. upgrade one runtime step at a time,
3. validate contract tests after each step.
