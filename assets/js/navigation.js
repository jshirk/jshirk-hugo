(() => {
    const toggle = document.querySelector('.nav-toggle');
    if (!toggle) return;
    const nav = document.getElementById(toggle.getAttribute('aria-controls'));
    const expanded = () => toggle.getAttribute('aria-expanded') === 'true';
    const close = () => toggle.setAttribute('aria-expanded', 'false');
    toggle.hidden = false;
    toggle.addEventListener('click', () => toggle.setAttribute('aria-expanded', String(!expanded())));
    for (const event of ['click', 'focusin']) {
        document.addEventListener(event, e => {
            if (expanded() && !toggle.contains(e.target) && !nav.contains(e.target)) close();
        });
    }
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && expanded()) {
            close();
            toggle.focus();
        }
    });
    window.matchMedia('(max-width: 539px)').addEventListener('change', close);
})();
