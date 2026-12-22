# Spell-check dictionaries

Hunspell dictionaries loaded by the spell-check worker on first use. They are
data files distributed unmodified under their own licenses (see `LICENSE` in
each folder); they are not covered by the project's AGPL license.

| Folder | Source | Version | License |
|---|---|---|---|
| `id/` | `id/id_ID.aff`, `id/id_ID.dic` from https://github.com/LibreOffice/dictionaries (hunspell-id, word list checked against KBBI 3rd edition) | commit `40580c5dbb5b06fbf402b5864e736527b05cd2f5` (2023-01-12) | LGPL-3.0-only |
| `en/` | `index.aff`, `index.dic` from the npm package `dictionary-en` 4.0.0 (en_US from SCOWL, https://github.com/wooorm/dictionaries) | 4.0.0 | MIT AND BSD (see `en/LICENSE`) |

SHA-256:

```
c625d5b237a489c452cf1f9c666600103e8093667dff89e7030a24217995dc79  id/index.aff
775ff17a52801f3d2ee80120952fb44cc9bac6c3cf61740de775e439851a5803  id/index.dic
8ae1f19d4840d957728ad90555d5a8dff6cc5c046279c95ff0c00fc0a0136c7b  en/index.aff
f0b1a234bd178bdd01875b2a392a9647f888b8fe879f79c52aae62c2759b3647  en/index.dic
```

To update, replace the files from the same sources, update the table and the
hashes, and run the spell-check tests.
