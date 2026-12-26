// Load the renderer and its styles only once the visitor has a system or
// valid roof geometry. An unsupported canvas must never block a calculation.
export function showArrayPreview(parent, options) {
  let preview = parent.querySelector(':scope > solar-array-view');
  if (!options?.system?.panelCount) {
    preview?.remove();
    return;
  }
  if (!preview) {
    preview = document.createElement('solar-array-view');
    preview.hidden = true;
    parent.append(preview);
  }
  preview.options = options;
  import('./array-view.js')
    .then(() => {
      if (preview.isConnected) preview.refresh();
    })
    .catch(() => {
      preview.hidden = true;
    });
}
