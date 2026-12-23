// Keep ordinary mail links usable if scripting or native dialogs are unavailable.
export function setupContact() {
  const dialog = document.getElementById('contact-sheet')
  if (!dialog.showModal) return dialog

  const address = document.getElementById('email-address')
  const copy = document.getElementById('copy-email')
  const status = document.getElementById('copy-status')
  for (const link of document.querySelectorAll('[data-email]')) {
    link.setAttribute('aria-haspopup', 'dialog')
    link.setAttribute('aria-controls', dialog.id)
    link.addEventListener('click', event => {
      event.preventDefault()
      dialog.showModal()
    })
  }
  document.getElementById('dismiss-contact').onclick = () => dialog.close()
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close()
  })
  // Don't forward keystrokes to the 3D tour or the project beneath the panel.
  dialog.addEventListener('keydown', event => event.stopPropagation())
  dialog.addEventListener('close', () => {
    copy.textContent = 'Copy'
    status.textContent = ''
  })
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(address.textContent)
      if (!dialog.open) return
      copy.textContent = 'Copied ✓'
      status.textContent = 'Email address copied.'
    } catch {
      if (!dialog.open) return
      // In-app browsers can deny clipboard access. Leave the text selectable.
      window.getSelection()?.selectAllChildren(address)
      status.textContent = 'Select the address above and copy it manually.'
    }
  }
  return dialog
}
