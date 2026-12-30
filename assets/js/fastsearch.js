import * as params from '@params';

// Two places use this: the search page, and the field in the top bar (opened by navigation.js,
// which loads this file the first time). Whichever is on the page gets connected.
let searchIndex;

function loadSearch(url) {
    if (!searchIndex) {
        searchIndex = fetch(url)
            .then(response => {
                if (!response.ok) throw new Error('Search index unavailable');
                return response.json();
            })
            .then(index => index.map(item => ({
                ...item,
                slug: new URL(item.permalink, document.baseURI).pathname.split('/').filter(Boolean).pop()?.replaceAll('-', ' '),
            })))
            .then(index => new Fuse(index, {
                keys: params.fuseOpts.keys,
                threshold: params.fuseOpts.threshold,
                ignoreLocation: true,
            }))
            .catch(error => {
                searchIndex = undefined;
                throw error;
            });
    }
    return searchIndex;
}

const words = text => text.toLowerCase().replace(/[’']/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// Posts that have every typed word in the title come first, then posts that have them in the
// description, then close spellings. Each group keeps the search engine's order.
function exactFirst(items, query) {
    const typed = words(query);
    const has = text => {
        const found = words(text);
        return typed.every(word => found.some(other => other.startsWith(word)));
    };
    const rank = ({ title, description, summary, category }) =>
        has(title) ? 0 : has([title, description, summary, ...category].join(' ')) ? 1 : 2;
    return items.map(item => [rank(item), item]).sort((a, b) => a[0] - b[0]).map(([, item]) => item);
}

// Returns the function that searches for what's typed now and hands the matches to `show`.
function searcher({ url, input, status, show }) {
    let revision = 0;
    return async () => {
        const request = ++revision;
        const query = input.value.trim();

        if (!query) {
            show([]);
            status.textContent = '';
            return;
        }

        if (!searchIndex) status.textContent = 'Loading search…';

        try {
            const fuse = await loadSearch(url);
            if (request !== revision) return;

            const matches = exactFirst(fuse.search(query).map(({ item }) => item), query);
            show(matches);
            status.textContent = (query === '42' ? 'The answer to life, the universe and everything. ' : '') +
                (matches.length === 1 ? '1 result' :
                matches.length ? matches.length + ' results' :
                'No results. Try a shorter word, or a different one.');
        } catch {
            if (request !== revision) return;
            show([]);
            status.textContent = 'Search is unavailable. Try again in a moment.';
        }
    };
}

function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
}

function searchPage(search) {
    const input = document.getElementById('searchInput');
    const results = document.getElementById('article-search-results');

    function resultCard({ title, permalink, description, readingTime }) {
        const card = element('li', 'post-entry');
        const heading = element('h2');
        const link = element('a', '', title);
        link.href = permalink;
        heading.append(link);
        card.append(heading, element('p', '', description));
        if (readingTime) card.append(element('p', 'search-reading-time', readingTime + ' min read'));
        return card;
    }

    const update = searcher({
        url: search.dataset.searchIndex,
        input,
        status: document.getElementById('search-status'),
        show: items => results.replaceChildren(...items.map(resultCard)),
    });

    input.addEventListener('input', update);
    input.addEventListener('search', update);

    search.addEventListener('keydown', event => {
        const active = document.activeElement;
        if (event.key === 'Escape') {
            event.preventDefault();
            input.value = '';
            update();
            input.focus();
            return;
        }

        const card = active.closest('.post-entry');
        if (event.key === 'ArrowDown') {
            const next = active === input ? results.firstElementChild : card?.nextElementSibling;
            if (next) {
                event.preventDefault();
                next.querySelector('a').focus();
            }
        } else if (event.key === 'ArrowUp' && card) {
            event.preventDefault();
            (card.previousElementSibling?.querySelector('a') ?? input).focus();
        } else if (event.key === 'ArrowRight' && card) {
            active.click();
        }
    });

    // Searches can be linked to, e.g. from the 404 page: /search/?q=morning+manifesto
    const linkedQuery = new URLSearchParams(location.search).get('q');
    if (linkedQuery) {
        input.value = linkedQuery.slice(0, 64);
        update();
    }
}

// The top bar: focus stays in the field, the arrow keys move through the results, and Enter opens
// the marked one, which is the best match until someone moves.
function searchBar(bar) {
    const FIRST = 8;
    const input = bar.querySelector('input');
    const list = bar.querySelector('[role="listbox"]');
    const more = bar.querySelector('.bar-more');
    let items = [];
    let marked = -1;
    let moved = false;

    function mark(index, scroll) {
        marked = index;
        [...list.children].forEach((option, i) => option.setAttribute('aria-selected', String(i === index)));
        const option = list.children[index];
        if (option) input.setAttribute('aria-activedescendant', option.id);
        else input.removeAttribute('aria-activedescendant');
        if (scroll) option?.scrollIntoView({ block: 'nearest' });
    }

    function draw(count) {
        list.replaceChildren(...items.slice(0, count).map(({ title, permalink, description, readingTime }, i) => {
            const option = element('li');
            option.id = 'bar-result-' + i;
            option.setAttribute('role', 'option');
            const link = element('a');
            link.href = permalink;
            link.tabIndex = -1;
            link.append(element('b', '', title), element('span', '', description));
            if (readingTime) link.append(element('small', '', readingTime + ' min read'));
            option.append(link);
            return option;
        }));
        more.hidden = items.length <= count;
        more.textContent = `Show all ${items.length} results`;
        input.setAttribute('aria-expanded', String(items.length > 0));
    }

    const search = searcher({
        url: bar.dataset.searchIndex,
        input,
        status: bar.querySelector('[role="status"]'),
        show(matches) {
            items = matches;
            moved = false;
            draw(FIRST);
            mark(items.length ? 0 : -1);
            bar.querySelector('.bar-panel').scrollTop = 0;
        },
    });
    let latest = search();
    input.addEventListener('input', () => { latest = search(); });

    more.addEventListener('click', () => {
        const next = list.children.length;
        draw(items.length);
        mark(next, true);
        moved = true;
        input.focus();
    });

    // Move the mark only when the mouse really moves, not when results appear under it.
    list.addEventListener('pointermove', event => {
        const option = event.target.closest('li');
        if (option && event.pointerType === 'mouse') mark([...list.children].indexOf(option));
    });

    input.addEventListener('keydown', event => {
        if (event.isComposing) return;
        const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
        if (step && list.children.length) {
            event.preventDefault();
            moved = true;
            mark((marked + step + list.children.length) % list.children.length, true);
        } else if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && list.children[marked]) {
            event.preventDefault();
            window.open(list.children[marked].firstElementChild.href, '_blank', 'noopener');
        }
    });

    bar.addEventListener('submit', async event => {
        event.preventDefault();
        // On a phone, the keyboard's search key puts the keyboard away so the results can be read.
        if (!moved && matchMedia('(pointer: coarse)').matches) {
            input.blur();
            return;
        }
        await latest;
        list.children[marked]?.firstElementChild.click();
    });
}

const page = document.querySelector('.article-search');
if (page) searchPage(page);
const bar = document.getElementById('bar-search');
if (bar) searchBar(bar);
