// main app script — now uses api, session, reservation modules
(async function(){
  // ensure API config loaded
  // load initial data
  try{
    await session.init();
  }catch(e){
    console.warn('Session init failed',e);
  }

  // NAVBAR enhancement: show user name and logout when logged in
  function enhanceNav(){
    const user = session.getCurrentUser();
    // header variants
    const authLinks = document.querySelector('.auth-links');
    if(authLinks){
      if(user){
        authLinks.innerHTML = `<span class="user-name">${escapeHtml(user.full_name||user.username)}</span> <span>|</span> <a href="#" id="logoutLink">Đăng xuất</a>`;
        const out = document.getElementById('logoutLink');
        out&&out.addEventListener('click', e=>{ e.preventDefault(); session.logout(); enhanceNav(); alert('Đã đăng xuất'); });
      } else {
        authLinks.innerHTML = `<a href="login.html">Đăng nhập</a> <span>|</span> <a href="register.html">Đăng ký</a>`;
      }
    }
    // other header variant
    const mainNav = document.querySelector('.main-nav');
    if(mainNav){
      // try to find a login link and replace with user info
      const loginLink = Array.from(mainNav.querySelectorAll('a')).find(a=>/login/i.test(a.textContent));
      if(loginLink){
        if(user){
          loginLink.textContent = user.full_name||user.username;
          loginLink.href = '#';
          loginLink.addEventListener('click', e=> e.preventDefault());
          // add logout next to it
          if(!mainNav.querySelector('#logoutLinkSmall')){
            const out = document.createElement('a'); out.href='#'; out.id='logoutLinkSmall'; out.textContent='Đăng xuất'; out.style.marginLeft='8px';
            out.addEventListener('click', e=>{ e.preventDefault(); session.logout(); enhanceNav(); alert('Đã đăng xuất'); });
            mainNav.appendChild(out);
          }
        } else {
          // ensure login text
          loginLink.textContent = 'Đăng nhập'; loginLink.href='login.html';
          const lo = mainNav.querySelector('#logoutLinkSmall'); lo && lo.remove();
        }
      }
    }
  }

  // HOME page rendering logic: fill featured books and events
  async function renderHome(){
    const isHome = location.pathname.endsWith('index.html') || location.pathname==='/' || location.pathname.endsWith('/');
    if(!isHome) return;
    // fetch data
    const books = await api.getBooks();
    const events = await api.getEvents();
    // featured: top rated
    const featured = (books||[]).slice().sort((a,b)=>(b.rating_score||0)-(a.rating_score||0)).slice(0,4);
    const newBooks = (books||[]).slice().sort((a,b)=>(b.publication_year||0)-(a.publication_year||0)).slice(0,4);

    const grids = document.querySelectorAll('.books-grid');
    if(grids && grids.length>0){
      // first grid -> featured
      const first = grids[0]; first.innerHTML='';
      const frag1 = document.createDocumentFragment();
      featured.forEach(b=>frag1.appendChild(makeBookCard(b)));
      first.appendChild(frag1);
      // second grid -> new books (if exists)
      if(grids.length>1){
        const second = grids[1]; second.innerHTML='';
        const frag2 = document.createDocumentFragment();
        newBooks.forEach(b=>frag2.appendChild(makeBookCard(b)));
        second.appendChild(frag2);
      }
    }

    // events: render first 3
    const eventCards = document.querySelectorAll('.event-card');
    if(eventCards && eventCards.length>0){
      // replace first block with list from events
      const container = eventCards[0].parentElement; // parent holds the event-card
      if(container){
        const listWrap = document.createElement('div');
        listWrap.className='events-list';
        events.slice(0,3).forEach(ev=>{
          const el = document.createElement('div'); el.className='event-card';
          el.innerHTML = `
            <img src="https://placehold.co/400x250/9e9e9e/fff?text=${encodeURIComponent(ev.event_name.substring(0,20))}" alt="Event">
            <div class="event-content">
              <h3>${escapeHtml(ev.event_name)}</h3>
              <p>${escapeHtml((ev.content_details&&ev.content_details[0])||'')}</p>
              <p><strong>Thời gian:</strong> ${escapeHtml(ev.time_range?.start_date||'')} - ${escapeHtml(ev.time_range?.end_date||'')}</p>
              <a href="events.html" class="btn-circle"><i class="fa-solid fa-arrow-right"></i></a>
            </div>
          `;
          listWrap.appendChild(el);
        });
        // replace the original first event-card container content
        const parent = document.querySelector('.events-section .container');
        if(parent){
          // remove existing static event-card(s)
          const existing = parent.querySelectorAll('.event-card'); existing.forEach(n=>n.remove());
          // insert listWrap before the more button
          const more = parent.querySelector('.text-center');
          parent.insertBefore(listWrap, more);
        }
      }
    }
  }

  // run navbar enhancement and home render
  try{ enhanceNav(); }catch(e){}
  try{ await renderHome(); }catch(e){ console.warn('renderHome error',e); }

  // Helper to create book card element
  function makeBookCard(b){
    const card = document.createElement('div');
    card.className='book-card';
    card.innerHTML = `
      <img src="img/placeholder.png" alt="cover">
      <h3>${escapeHtml(b.book_title||b.title||'Untitled')}</h3>
      <p>${escapeHtml(b.author||'')}</p>
      <p class="meta">${escapeHtml(b.category||b.genre||'')}</p>
      <a href="book-detail.html?id=${b.id}" class="detail-link">Xem chi tiết</a>
    `;
    return card;
  }

  function escapeHtml(s){ return String(s||'').replace(/[&<>\"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"})[c]); }

  async function renderBooks(page=1,q=''){
    const per = 12;
    const all = await api.getBooks();
    let list = (all||[]).filter(b=>{
      const text = ((b.book_title||b.title)||'') + ' ' + (b.author||'') + ' ' + (b.category||b.genre||'');
      return text.toLowerCase().includes((q||'').toLowerCase());
    });
    const total = list.length;
    const pages = Math.max(1,Math.ceil(total/per));
    const grid = document.getElementById('bookGrid');
    if(grid){
      grid.innerHTML='';
      const frag = document.createDocumentFragment();
      list.slice((page-1)*per,page*per).forEach(b=>frag.appendChild(makeBookCard(b)));
      grid.appendChild(frag);
    }
    const pag = document.getElementById('pagination');
    if(pag){
      pag.innerHTML = '';
      for(let i=1;i<=pages;i++){
        const btn = document.createElement('button');
        btn.textContent = i;
        if(i===page) btn.classList.add('active');
        btn.onclick=()=>renderBooks(i,q);
        pag.appendChild(btn);
      }
    }
  }

  // Wire books page
  if(location.pathname.endsWith('books.html')){
    const params = new URLSearchParams(location.search);
    const q = params.get('q')||'';
    const qInput = document.getElementById('q');
    if(qInput) qInput.value = q;
    renderBooks(1,q);
    const form = document.getElementById('searchForm');
    if(form) form.onsubmit = e=>{ e.preventDefault(); const v=document.getElementById('q').value; renderBooks(1,v); };
  }

  // Book detail page
  if(location.pathname.endsWith('book-detail.html')){
    const params = new URLSearchParams(location.search);
    const id = Number(params.get('id')) || null;
    if(id){
      const all = await api.getBooks();
      const book = (all||[]).find(b=>Number(b.id)===id);
      if(book){
        document.getElementById('title').textContent = book.book_title || book.title;
        document.getElementById('description').textContent = book.description || '';
        document.getElementById('stock').textContent = book.stock!=null?book.stock:'-';
        // fill additional fields if present
        const map = {
          author: book.author,
          category: book.category,
          publisher: book.publisher,
          year: book.publication_year,
          language: book.language,
          page_count: book.page_count,
          cover_type: book.cover_type,
          location: book.location,
          rating: book.rating_score
        };
        Object.keys(map).forEach(k=>{ const el = document.getElementById(k); if(el) el.textContent = map[k]!=null?map[k]:''; });
      }
    }
    const btn = document.getElementById('reserveBtn');
    if(btn){
      btn.onclick = async ()=>{
        try{
          const user = session.getCurrentUser();
          if(!user) { alert('Vui lòng đăng nhập trước khi đặt trước.'); window.location.href='login.html'; return; }
          reservation.reserve(user, id);
          document.getElementById('notify').textContent = 'Đặt trước thành công. Vui lòng đến thư viện trong 48 giờ.';
        }catch(err){
          document.getElementById('notify').textContent = err.message || 'Không thể đặt trước.';
        }
      };
    }
  }

  // Auth pages
  if(location.pathname.endsWith('login.html')){
    const form = document.getElementById('loginForm');
    form.onsubmit = async e=>{
      e.preventDefault();
      const email = document.getElementById('loginEmail').value;
      const password = document.getElementById('loginPassword').value;
      try{
        const user = session.login({email,password});
        alert('Đăng nhập thành công: '+user.full_name);
        // update navbar
        enhanceNav();
        // redirect to home
        window.location.href = 'index.html';
      }catch(err){
        alert('Lỗi: '+err.message);
      }
    };
  }

  if(location.pathname.endsWith('register.html')){
    const form = document.getElementById('registerForm');
    form.onsubmit = async e=>{
      e.preventDefault();
      const name = document.getElementById('registerName').value;
      const email = document.getElementById('registerEmail').value;
      const phone = document.getElementById('registerPhone').value;
      const password = document.getElementById('registerPassword').value;
      try{
        const newUser = session.register({full_name:name,email,phone_number:phone,username:email.split('@')[0],password});
        alert('Đăng ký thành công: '+newUser.full_name);
        enhanceNav();
        window.location.href = 'index.html';
      }catch(err){
        alert('Lỗi: '+err.message);
      }
    };
  }

  // Events page render
  if(location.pathname.endsWith('events.html')){
    const list = document.getElementById('eventsList');
    if(list){
      const evs = await api.getEvents();
      list.innerHTML='';
      evs.forEach(ev=>{
        const el = document.createElement('div'); el.className='event-item';
        el.innerHTML = `<h3>${escapeHtml(ev.event_name)}</h3>
          <p>${escapeHtml(ev.objectives?.[0]||ev.content_details?.[0]||'')}</p>
          <p><strong>Thời gian:</strong> ${escapeHtml(ev.time_range?.start_date||'')} - ${escapeHtml(ev.time_range?.end_date||'')}</p>
        `;
        list.appendChild(el);
      });
    }
  }

})();

// legacy dashboard and hold processing retained
if(document.getElementById('holdTable')){
  const tbody = document.querySelector('#holdTable tbody');
  let holds=[
    {time:'2026-03-10 09:12','user':'Nguyễn A','book':'Sổ tay nhà thôi miên','status':'Đang chờ'}
  ];
  function refresh(){
    tbody.innerHTML = holds.map(h=>`
      <tr>
        <td>${h.time}</td><td>${h.user}</td><td>${h.book}</td>
        <td>${h.status}</td>
        <td>
          <button onclick="process(this)">Xử lý</button>
        </td>
      </tr>`).join('');
  }
  window.process = btn=>{
    const tr=btn.closest('tr');
    tr.cells[3].textContent='Đã có sách';
  };
  refresh();
}

// small helpers for pages that still use inline alert handlers
if(document.getElementById('reserveBtn') && !location.pathname.endsWith('book-detail.html')){
  document.getElementById('reserveBtn').onclick=() => {
    const notify = document.getElementById('notify');
    if(notify) notify.textContent = 'Đặt trước thành công! Vui lòng đến thư viện trong 48h.';
  };
}

// Simple init: append API & session scripts if not present (for pages loaded without them)
(function ensureDeps(){
  const head = document.head || document.getElementsByTagName('head')[0];
  function addIfMissing(src){
    if(!Array.from(document.scripts).some(s=>s.src && s.src.includes(src))) {
      const s=document.createElement('script'); s.src=src; s.async=false; head.appendChild(s);
    }
  }
  // app.js is already loaded; but ensure api/session/reservation exist when possible
  addIfMissing('js/api.js');
  addIfMissing('js/session.js');
  addIfMissing('js/reservation.js');
})();
