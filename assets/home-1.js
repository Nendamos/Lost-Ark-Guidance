
  // Home > Updates: show the latest 3, with a button to show all
  (function () {
    const box = document.getElementById('updates'), btn = document.getElementById('updates-toggle');
    if (!box || !btn) return;
    const total = box.querySelectorAll('#updates-list > li').length;
    if (total <= 3) return;
    const label = () => {
      const open = !box.classList.contains('is-collapsed');
      btn.innerHTML = open ? 'Show latest<span class="u-long"> only</span>' : 'View all<span class="u-long"> updates</span> (' + total + ')';
      btn.setAttribute('aria-expanded', String(open));
    };
    box.classList.add('is-collapsed'); btn.hidden = false; label();
    btn.addEventListener('click', () => {
      const wasOpen = !box.classList.contains('is-collapsed');
      box.classList.toggle('is-collapsed'); label();
      if (wasOpen) box.scrollIntoView({ block: 'nearest' });
    });
  })();
