// Later: plug TMDb by setting TMDB_API_KEY variable and uncommenting fetch parts.

const TMDB_API_KEY = ""; 

// ---------- Utilities ----------
const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));
const toast = (msg, ms = 1600) => {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  setTimeout(()=>t.classList.add("hidden"), ms);
};

const storage = {
  get(k, fallback=null){ try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch(e){ return fallback } },
  set(k, v){ localStorage.setItem(k, JSON.stringify(v)) },
};

// compute age from birthdate string YYYY-MM-DD
function computeAge(birthdateStr){
  if(!birthdateStr) return "—";
  const b = new Date(birthdateStr);
  if (isNaN(b)) return "—";
  const now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
  return age;
}

// group filmography year-wise for an actor from movie list
function actorFilmography(actorId, movies){
  const list = movies
    .filter(m => m.cast && m.cast.some(c => c.id === actorId || c.name === actorId))
    .map(m => ({id: m.id, title: m.title, year: m.year || 0}));
  // group by year descending
  const byYear = {};
  list.forEach(item => {
    const y = item.year || "Unknown";
    byYear[y] = byYear[y] || [];
    byYear[y].push(item);
  });
  const years = Object.keys(byYear).sort((a,b)=>parseInt(b)-parseInt(a));
  return years.map(y => ({year: y, movies: byYear[y]}));
}

// ---------- App state ----------
const state = {
  movies: [],
  filtered: [],
  watchlists: storage.get('watchlists', {Watching:[], Planned:[], Completed:[]}),
  customLists: storage.get('customLists', {}), // name -> [movieIds]
};

// ---------- DOM nodes ----------
const grid = $("#grid");
const searchInput = $("#searchInput");
const genreFilter = $("#genreFilter");
const yearFilter = $("#yearFilter");
const sortSelect = $("#sortSelect");
const resultCount = $("#resultCount");
const selectedMovieSummary = $("#selectedMovieSummary");
const watchlistQuick = $("#watchlistQuick");

// modals
const movieModal = $("#movieModal");
const movieDetail = $("#movieDetail");
const closeMovieModal = $("#closeMovieModal");
const actorModal = $("#actorModal");
const actorDetail = $("#actorDetail");
const closeActorModal = $("#closeActorModal");
const customListsDiv = $("#customLists");
const createListBtn = $("#createListBtn");
const newListNameInput = $("#newListName");
const openListsBtn = $("#openListsBtn");
const openWatchlistsBtn = $("#openWatchlistsBtn");
const genreSet = new Set();
const yearSet = new Set();

// ---------- Loading data ----------
async function loadMovies(){
  try {
    const resp = await fetch('data/movies.json');
    const data = await resp.json();
    // Ensure each movie has expected keys
    state.movies = data.map(m => ({
      id: m.id ?? (m.title + "-" + (m.year||"")),
      title: m.title || "Untitled",
      year: m.year || null,
      genres: m.genre || [],
      synopsis: m.plot || "",
      poster: m.poster_url || `https://picsum.photos/seed/${encodeURIComponent(m.title)}/400/600`,
      crew: m.crew || {},
      cast: m.actors || []
    }));
    buildFilters();
    applyFilters();
    renderCustomLists();
  } catch(err){
    console.error('Failed to load movies.json', err);
    toast("Failed to load movies.json — check console");
  }
}

// ---------- Filters & search ----------
function buildFilters(){
  state.movies.forEach(m => {
    (m.genres||[]).forEach(g => genreSet.add(g));
    if (m.year) yearSet.add(m.year);
  });
  // populate selects
  const garr = Array.from(genreSet).sort();
  garr.forEach(g => {
    const o = document.createElement('option');
    o.value = g; o.textContent = g;
    genreFilter.appendChild(o);
  });
  const yarr = Array.from(yearSet).sort((a,b)=>b-a);
  yarr.forEach(y=>{
    const o = document.createElement('option');
    o.value = y; o.textContent = y;
    yearFilter.appendChild(o);
  });
}

function applyFilters(){
  const q = (searchInput.value || "").trim().toLowerCase();
  const genre = genreFilter.value;
  const year = yearFilter.value;
  const sort = sortSelect.value;

  const filtered = state.movies.filter(m => {
    if (genre && !(m.genres||[]).includes(genre)) return false;
    if (year && String(m.year) !== String(year)) return false;
    if (!q) return true;
    // search title, synopsis, crew, cast names
    if (m.title.toLowerCase().includes(q)) return true;
    if ((m.synopsis||"").toLowerCase().includes(q)) return true;
    if ((m.crew && JSON.stringify(m.crew).toLowerCase().includes(q))) return true;
    if ((m.cast||[]).some(c => (c.name||"").toLowerCase().includes(q))) return true;
    return false;
  });

  // sort
  if (sort === 'title') filtered.sort((a,b)=>a.title.localeCompare(b.title));
  else if (sort === 'year-desc') filtered.sort((a,b)=> (b.year||0) - (a.year||0));
  else if (sort === 'year-asc') filtered.sort((a,b)=> (a.year||0) - (b.year||0));

  state.filtered = filtered;
  renderGrid();
}

function renderGrid(){
  grid.innerHTML = "";
  resultCount.textContent = state.filtered.length;
  if (state.filtered.length === 0){
    grid.innerHTML = `<div style="padding:18px;color:var(--muted)">No results</div>`;
    return;
  }
  state.filtered.forEach(m=>{
    const card = document.createElement('div');
    card.className = 'card';
    card.dataset.mid = m.id;
    card.innerHTML = `
      <div class="poster" style="background-image:url('${m.poster}')"></div>
      <div class="card-body">
        <h4>${escapeHtml(m.title)}</h4>
        <div class="meta">${m.year || ""} • ${ (m.genres||[]).slice(0,2).join(", ") }</div>
        <div class="genre">${(m.synopsis||"").slice(0,90)}${(m.synopsis||"").length>90 ? '…':''}</div>
      </div>
    `;
    // click opens details
    card.addEventListener('click', ()=> openMovie(m.id));
    grid.appendChild(card);
  });
}

// ---------- Movie detail ----------
function openMovie(movieId){
  const m = state.movies.find(x=>x.id===movieId);
  if (!m) return;
  selectedMovieSummary.innerHTML = `<strong>${escapeHtml(m.title)}</strong> (${m.year || '—'})`;
  // build modal content
  movieDetail.innerHTML = buildMovieDetailHtml(m);
  // attach event listeners inside modal (watchlist buttons, actor clicks)
  // watchlist buttons
  $$('.watchlist-btn').forEach(btn=>{
    btn.addEventListener('click', (ev)=>{
      const list = btn.dataset.list;
      toggleWatchlist(list, m.id);
      ev.stopPropagation();
      updateWatchlistQuick();
      renderCustomLists();
    });
  });
  // add to custom list buttons
  $$('.add-to-list-btn').forEach(btn=>{
    btn.addEventListener('click', (ev)=>{
      const listname = btn.dataset.list;
      addToCustomList(listname, m.id);
      ev.stopPropagation();
      toast(`Added to ${listname}`);
      renderCustomLists();
    });
  });

  // actor clicks open actor modal
  $$('.actor-link').forEach(a=>{
    a.addEventListener('click',(ev)=>{
      ev.stopPropagation();
      const aid = a.dataset.aid;
      openActor(aid);
    });
  });

  movieModal.classList.remove('hidden');
  movieModal.setAttribute('aria-hidden', 'false');
}

function buildMovieDetailHtml(m){
  const crewHtml = `
    <div class="crew">
      <strong>Cast:</strong> ${(m.cast || '—')}<br/>
    </div>
  `;

  const castHtml = (m.cast || []).map(c=>{}).join(''); 

  // watchlist buttons
  const lists = Object.keys(state.watchlists).concat(Object.keys(state.customLists));
  const watchBtns = ['Watching','Planned','Completed'].map(l=>{
    const inList = state.watchlists[l] && state.watchlists[l].includes(m.id);
    return `<button class="small watchlist-btn create-btn" data-list="${l}">${inList ? 'Remove from' : 'Add to'} ${l}</button>`;
  }).join(' ');

  // custom lists add menu
  const customAdd = Object.keys(state.customLists).length === 0 ? '' :
    `<div style="margin-top:8px;"><strong>Add to custom list:</strong>
      ${(Object.keys(state.customLists)).map(name => `<button class="small add-to-list-btn create-btn" data-list="${escapeHtml(name)}">${escapeHtml(name)}</button>`).join(' ')}</div>`;

  return `
    <div class="detail-top">
      <div class="detail-poster" style="background-image:url('${m.poster}')"></div>
      <div class="detail-main">
        <h2>${escapeHtml(m.title)} <span class="meta">(${m.year||'—'})</span></h2>
        <div class="meta">${(m.genres||[]).join(' • ')}</div>
        <p style="margin-top:10px">${escapeHtml(m.synopsis)}</p>
        <div style="margin-top:8px">${watchBtns}</div>
        ${customAdd}
        ${crewHtml}
      </div>
    </div>
  `;
}

// ---------- Actor modal ----------
function openActor(actorId){
  // actorId might be id or name; find actor across movie cast
  let actor = null;
  for (const m of state.movies){
    for (const c of (m.cast||[])){
      if (c.id === actorId || c.name === actorId){
        actor = c;
        break;
      }
    }
    if (actor) break;
  }
  if (!actor){
    actorDetail.innerHTML = `<div class="panel"><p>Actor details not found in local data.</p></div>`;
    actorModal.classList.remove('hidden'); actorModal.setAttribute('aria-hidden','false');
    return;
  }
  const age = computeAge(actor.birthdate);
  const filmog = actorFilmography(actor.id || actor.name, state.movies);
  const filmogHtml = filmog.map(y=>{
    return `<div style="margin-top:8px"><strong>${y.year}</strong><ul>${y.movies.map(mm=>`<li><button class="small" data-mid="${mm.id}" onclick="openFromActor('${mm.id}')">${escapeHtml(mm.title)} (${mm.year||'—'})</button></li>`).join('')}</ul></div>`;
  }).join('');

  actorDetail.innerHTML = `
    <div style="display:flex;gap:12px;align-items:center">
      <img src="${actor.thumb || 'https://i.pravatar.cc/150'}" alt="${escapeHtml(actor.name)}" style="width:120px;height:120px;border-radius:10px;object-fit:cover">
      <div>
        <h2 style="margin:0">${escapeHtml(actor.name)}</h2>
        <div class="meta">Born: ${escapeHtml(actor.birthdate || '—')} • Age: ${age}</div>
      </div>
    </div>
    <div style="margin-top:12px">
      <h3>Filmography</h3>
      ${filmogHtml || '<div class="meta">No filmography found</div>'}
    </div>
  `;

  // attach button listeners for movies inside actor modal
  // openFromActor will be attached globally below
  actorModal.classList.remove('hidden'); actorModal.setAttribute('aria-hidden','false');
}

// helper for buttons inside generated markup to open movie (exposed globally)
window.openFromActor = function(mid){
  // close actor modal and open movie
  actorModal.classList.add('hidden'); actorModal.setAttribute('aria-hidden','true');
  openMovie(mid);
};

// ---------- Watchlists ----------
function toggleWatchlist(listName, movieId){
  if(!state.watchlists[listName]) state.watchlists[listName] = [];
  const arr = state.watchlists[listName];
  const idx = arr.indexOf(movieId);
  if (idx >= 0) {
    arr.splice(idx,1);
    toast(`Removed from ${listName}`);
  } else {
    arr.push(movieId);
    toast(`Added to ${listName}`);
  }
  storage.set('watchlists', state.watchlists);
}

function updateWatchlistQuick(){
  watchlistQuick.innerHTML = "";
  ['Watching','Planned','Completed'].forEach(list=>{
    const ul = document.createElement('li');
    const movies = (state.watchlists[list] || []).slice(0,6).map(id => {
      const m = state.movies.find(x=>x.id===id);
      if(!m) return null;
      return `<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px">
        <img src="${m.poster}" style="width:44px;height:60px;object-fit:cover;border-radius:6px"/>
        <div style="flex:1">
          <div style="font-size:13px">${escapeHtml(m.title)}</div>
          <div class="meta" style="font-size:12px">${m.year || ''}</div>
        </div>
      </div>`;
    }).filter(Boolean).join('');
    if (movies) {
      const container = document.createElement('div');
      container.innerHTML = `<strong>${list}</strong><div style="margin-top:8px">${movies}</div>`;
      watchlistQuick.appendChild(container);
    }
  });
}

// ---------- Custom lists ----------
function renderCustomLists(){
  customListsDiv.innerHTML = "";
  const names = Object.keys(state.customLists || {});
  if (names.length === 0) {
    customListsDiv.innerHTML = `<div class="meta">No custom lists yet</div>`;
    return;
  }
  names.forEach(name=>{
    const wrapper = document.createElement('div');
    wrapper.className = 'panel';
    wrapper.style.marginBottom = '8px';
    const items = (state.customLists[name] || []).map(id=>{
      const m = state.movies.find(x=>x.id===id);
      return `<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px">
        <img src="${m?.poster || ''}" style="width:44px;height:60px;object-fit:cover;border-radius:6px"/>
        <div style="flex:1">
          <div style="font-size:13px">${escapeHtml(m?.title || 'Unknown')}</div>
          <div class="meta" style="font-size:11px">${m?.year || ''}</div>
        </div>
        <div>
          <button class="small remove-from-custom create-btn" data-list="${escapeHtml(name)}" data-mid="${id}">Remove</button>
        </div>
      </div>`;
    }).join('');
    wrapper.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center">
      <strong>${escapeHtml(name)}</strong>
      <div>
        <button class="small rename-list create-btn" data-name="${escapeHtml(name)}">Rename</button>
        <button class="small delete-list create-btn" data-name="${escapeHtml(name)}">Delete</button>
      </div>
    </div>
    <div style="margin-top:8px">${items || '<div class="meta">No movies</div>'}</div>
    <div style="margin-top:8px"><button class="small add-sample create-btn" data-name="${escapeHtml(name)}">Add first search result</button></div>`;
    customListsDiv.appendChild(wrapper);
  });

  // attach handlers
  $$('.remove-from-custom').forEach(btn=>{
    btn.addEventListener('click',(ev)=>{
      const name = btn.dataset.list;
      const mid = btn.dataset.mid;
      removeFromCustomList(name, mid);
      renderCustomLists();
      ev.stopPropagation();
    });
  });
  $$('.delete-list').forEach(btn=>{
    btn.addEventListener('click',(ev)=>{
      const name = btn.dataset.name;
      if (confirm(`Delete list "${name}"?`)){
        delete state.customLists[name];
        storage.set('customLists', state.customLists);
        renderCustomLists();
      }
      ev.stopPropagation();
    });
  });
  $$('.rename-list').forEach(btn=>{
    btn.addEventListener('click',(ev)=>{
      const old = btn.dataset.name;
      const nn = prompt("New name", old);
      if (nn && nn.trim()){
        state.customLists[nn.trim()] = state.customLists[old];
        delete state.customLists[old];
        storage.set('customLists', state.customLists);
        renderCustomLists();
      }
      ev.stopPropagation();
    });
  });
  $$('.add-sample').forEach(btn=>{
    btn.addEventListener('click',(ev)=>{
      const name = btn.dataset.name;
      const first = state.filtered[0];
      if (!first) return toast("No movie in results");
      addToCustomList(name, first.id);
      renderCustomLists();
      ev.stopPropagation();
    });
  });
}

function addToCustomList(listName, movieId){
  if (!state.customLists[listName]) state.customLists[listName] = [];
  if (!state.customLists[listName].includes(movieId)) {
    state.customLists[listName].push(movieId);
    storage.set('customLists', state.customLists);
  }
}
function removeFromCustomList(listName, movieId){
  const arr = state.customLists[listName] || [];
  const idx = arr.indexOf(movieId);
  if (idx>=0) {
    arr.splice(idx,1);
    storage.set('customLists', state.customLists);
    toast('Removed from list');
  }
}

// ---------- UI wiring ----------
searchInput.addEventListener('input', debounce(()=>applyFilters(), 180));
genreFilter.addEventListener('change', applyFilters);
yearFilter.addEventListener('change', applyFilters);
sortSelect.addEventListener('change', applyFilters);

closeMovieModal.addEventListener('click', ()=>{
  movieModal.classList.add('hidden'); movieModal.setAttribute('aria-hidden','true');
});
closeActorModal.addEventListener('click', ()=>{
  actorModal.classList.add('hidden'); actorModal.setAttribute('aria-hidden','true');
});

createListBtn.addEventListener('click', ()=>{
  const name = (newListNameInput.value || "").trim();
  if(!name) return toast("Enter a list name");
  if (state.customLists[name]) return toast("List exists");
  state.customLists[name] = [];
  storage.set('customLists', state.customLists);
  newListNameInput.value = "";
  renderCustomLists();
  toast("List created");
});

openListsBtn.addEventListener('click', ()=>{
  // scroll right column into view quickly
  document.querySelector('.right-col').scrollIntoView({behavior:'smooth'});
});
openWatchlistsBtn.addEventListener('click', ()=>{
  document.querySelector('.left-col').scrollIntoView({behavior:'smooth'});
});

// ---------- helpers ----------
function escapeHtml(s){
  if (!s && s !== 0) return '';
  return String(s).replace(/[&<>"']/g, (m) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

function debounce(fn, wait=200){
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(()=>fn(...args), wait);
  };
}

// ---------- Startup ----------
loadMovies().then(()=>{
  updateWatchlistQuick();
});

// ---------- TMDb integration notes (optional) ----------
// If you later want richer actor data:
//  - Use TMDB person endpoint: https://api.themoviedb.org/3/search/person?api_key=KEY&query={actorName}
//  - Then fetch person details: https://api.themoviedb.org/3/person/{person_id}?api_key=KEY
//  - And combined credits: https://api.themoviedb.org/3/person/{person_id}/combined_credits?api_key=KEY
// Keep keys secret on server; if calling from client, consider a proxy.

