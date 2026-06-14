# Changelog

> All notable changes to this project will be documented here.
>
> **Format:** [Keep a Changelog](https://keepachangelog.com/en/1.0.0/)
> **Versioning:** [Semantic Versioning](https://semver.org/spec/v2.0.0.html)

---

## [1.0.0] — Initial Release

### Added

| Item | Description |
|------|-------------|
| Multi-Language Support | Complete Display Name Styles System implementations in **TypeScript**, **JavaScript**, and **Python** |
| TypeScript Documentation | Full TypeScript API reference in `ts.md` with installation, configuration, presets, troubleshooting |
| Environment Template | `.env.example` with all configurable environment variables documented |
| Auto-Discovery | Automatic endpoint discovery and cached working configuration testing |
| Preset Rotation | 7 built-in presets (`sinistre-neon-white`, `cherry-toon-white`, etc.) |
| Guild Support | Guild-scoped profile updating |
| Logging | JSONL logging + Markdown report generation on each run |
| Project Files | `.env.example`, `CONTRIBUTING.md`, `LICENSE`, and `CHANGELOG.md` |
| Table of Contents | Quick links for TypeScript in `README.md` |
| Updated Contributing | Multi-repository references for contributions |

### Fixed

| Issue | Fix |
|-------|-----|
| Python Logger Callbacks | Fixed unawaited logger callbacks in the Python API module — loggers are now properly synchronous |
| TypeScript Compilation | Resolved type compilation errors regarding static properties |
| JavaScript Fallback | Added strict fallback return logic in the JavaScript API fetch loop |
| Python Deprecations | Fixed `datetime.utcnow()` deprecation warnings and improved error handling blocks |

---

Full project history available on [KyronixStudio GitHub](https://github.com/kyronixstudio)