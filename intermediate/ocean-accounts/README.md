# Ocean Accounts snapshot (draft-v0)

Static SEEA tables for the Cambodia screening console. **Outside** `contract/platform.json` and `delivery/open-cleared/v0.3.0`.

- Status: Draft / UNVERIFIED
- `public_ready`: false (do not flip in scripts)
- Fetch path for the Vite app: `public/ocean-accounts/`
- Rebuild: `python3 intermediate/ocean-accounts/compile_snapshot.py --timeseries --gmw-1996 … --gmw-2025 …`
- Annual series: GMW v4.1.12 1985–2025, not a single year.
- Extra extent year: 2015 from the same locked GMW product, or `..` if that year cannot be measured.

GO/CAUTION hectares are not written here. Screen `area_ha` remains EPSG:32648.

Source vectors are downloaded at compile time and are not committed.
