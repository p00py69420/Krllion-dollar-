# Keepsake 3D models

Drop a model here (`.glb` or `.fbx`), then in /admin/keepsakes set the product's model URL to
`/models/keepsake/<file>` (or upload the file there directly), and set where the QR code and the
names sit on the model (`qr_area`, `text_area`, in the model's own units, facing +Z).

While a product has no model, the site shows a placeholder plaque (components/keepsake/Placeholder.tsx).
