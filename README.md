# Supply Chain Inventory Tracker

A lightweight browser app for tracking supply-chain inventory batches through statuses such as:

- Ordered
- Received
- In Inspection
- Available
- Used
- Quarantined
- Disposed

## Features

- Add inventory batches with item details, quantity, unit, SKU, and supplier
- Move each batch through the lifecycle with one click
- Filter inventory by status
- View status totals in a summary panel
- See recent status history
- Persist all data in browser `localStorage`

## Run locally

Since this is a static app, open `index.html` directly or serve the folder:

```bash
python3 -m http.server 4173
```

Then browse to `http://localhost:4173`.
