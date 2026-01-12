(function(){
  // Адреса твого Python сервера (порт 8080, як у твоєму app.py)
  const API_URL = 'http://127.0.0.1:5000/items';

  const pages = {
    home: document.getElementById('page_home'),
    create: document.getElementById('page_create')
  };
  const itemContainer = document.getElementById('item_conteiner');
  const addForm = document.getElementById('add_form');
  const previewArea = document.getElementById('preview_area');
  const quickSearch = document.getElementById('quick_search');
  const quickSearchBtn = document.getElementById('quick_search_btn');
  const sortSelect = document.getElementById('sort_select');
  const totalCountEl = document.getElementById('total_count');
  const totalSumEl = document.getElementById('total_sum');
  const deletePlace = document.getElementById('delete_place');
  const createTitle = document.querySelector('#page_create h3');
 
  // Змінна для зберігання локальної копії даних для відображення
  let cards = [];
  let filter = '';
  let sortMode = 'none';
 
  // Routing
  function showPage(name){
    Object.values(pages).forEach(p => p.classList.add('hidden'));
    pages[name].classList.remove('hidden');
    if(name === 'home') renderList();
    if(name === 'create') previewRender();
  }
  function handleHash(){
    const h = location.hash.replace('#','') || 'home';
    showPage(h);
  }
  window.addEventListener('hashchange', handleHash);
  handleHash();
 
  // Utilities
  function escapeHtml(s){ return String(s).replace(/[&<>"']+/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]||ch)) }
 
  // --- API FUNCTIONS (Взаємодія з сервером) ---

  // 1. READ (Отримання даних)
  async function fetchCards() {
      try {
          const response = await fetch(API_URL);
          if (!response.ok) throw new Error('Failed to fetch');
          const data = await response.json();
          
          // Мапінг даних: сервер віддає 'carats', а фронтенд очікує 'noc'
          cards = data.map(item => ({
              id: item.id,
              name: item.name,
              price: item.price,
              noc: item.carats,
              image: item.image
          }));
          
          renderList();
      } catch (error) {
          console.error("Помилка завантаження:", error);
          itemContainer.innerHTML = '<li style="color:red">Server connection error. Ensure app.py is running on port 5000.</li>';
      }
  }

  // 2. CREATE (Створення)
  async function createCardAPI(cardData) {
      const payload = {
          name: cardData.name,
          price: cardData.price,
          carats: cardData.noc, 
          image: cardData.image
      };

      await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
      });
      await fetchCards(); // Оновлюємо список
  }

  // 3. UPDATE (Редагування)
  async function updateCardAPI(id, cardData) {
      const payload = {
          name: cardData.name,
          price: cardData.price,
          carats: cardData.noc,
          image: cardData.image
      };

      await fetch(`${API_URL}/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
      });
      await fetchCards();
  }

  // 4. DELETE (Видалення)
  async function deleteCardAPI(id) {
      await fetch(`${API_URL}/${id}`, {
          method: 'DELETE'
      });
      await fetchCards();
  }

  // --- RENDER & LOGIC ---
 
  // Render list
  function renderList(){
    itemContainer.innerHTML = '';
    let list = cards.slice();
 
    // Клієнтська фільтрація (можна також зробити серверну через ?search=)
    if(filter){
      const letters = filter.toLowerCase().split('');
      list = list.filter(c=>{
        const name = c.name.toLowerCase();
        return letters.every(l => name.includes(l));
      });
    }
 
    if(sortMode==='asc') list.sort((a,b)=>a.price-b.price);
    if(sortMode==='desc') list.sort((a,b)=>b.price-a.price);
 
    list.forEach(c=>{
      const li = document.createElement('li');
      li.className = 'card_one';
      li.draggable = true;
      li.dataset.id = c.id; // ID тепер приходить з сервера (число)
      li.innerHTML = `
        <div style="width:100%;height:120px;display:flex;align-items:center;justify-content:center">
          ${c.image ? `<img src="${c.image}" alt="${escapeHtml(c.name)}" onerror="this.style.display='none'">` 
          : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#fafafa;color:#777">No image</div>`}
        </div>
        <div class="card_body">
          <div style="display:flex;justify-content:space-between">
            <strong class="card_name">${escapeHtml(c.name)}</strong>
            <small>${escapeHtml(c.noc)} ct</small>
          </div>
          <div style="display:flex;justify-content:space-between">
            <span class="card_price">${Number(c.price)}</span>
            <button data-action="edit">Edit</button>
          </div>
        </div>
      `;
      
      // Drag Start
      li.addEventListener('dragstart', ev=>{
        ev.dataTransfer.setData('text/plain', c.id);
        ev.dataTransfer.effectAllowed = 'move';
      });

      // Edit Button Click
      li.querySelector('[data-action="edit"]').addEventListener('click', ()=>{
        location.hash = '#create';
        document.getElementById('input_name').value = c.name;
        document.getElementById('input_price').value = c.price;
        document.getElementById('input_noc').value = c.noc;
        document.getElementById('input_image_url').value = c.image || '';
        addForm.dataset.editId = c.id; // Зберігаємо ID для редагування
        createTitle.textContent = 'Edit card (ID: ' + c.id + ')';
        previewRender();
      });

      itemContainer.appendChild(li);
    });
 
    totalCountEl.textContent = list.length;
    totalSumEl.textContent = list.reduce((s,x)=>s+Number(x.price||0),0);
  }
 
  // Preview Logic
  function previewRender(){
    const n = document.getElementById('input_name').value || '—';
    const p = document.getElementById('input_price').value || '0';
    const noc = document.getElementById('input_noc').value || '0';
    const img = document.getElementById('input_image_url').value || '';
    previewArea.innerHTML = `
      <div style="border:1px solid #ddd;padding:8px;width:220px">
        ${img ? `<img src="${img}" style="width:100%;height:120px;object-fit:cover" onerror="this.style.display='none'">` 
        : `<div style="width:100%;height:120px;display:flex;align-items:center;justify-content:center;background:#f4f4f4;color:#888">No image</div>`}
        <div style="padding-top:8px">
          <strong>${escapeHtml(n)}</strong><div>${escapeHtml(p)}</div><small>${escapeHtml(noc)} ct</small>
        </div>
      </div>
    `;
  }
 
  // Form submit
  addForm.addEventListener('input', previewRender);
  
  addForm.addEventListener('submit', async function(e){
    e.preventDefault();
    const name = document.getElementById('input_name').value.trim();
    const price = Number(document.getElementById('input_price').value);
    const noc = Number(document.getElementById('input_noc').value);
    const image = document.getElementById('input_image_url').value.trim();
    
    const editId = addForm.dataset.editId;
 
    const itemData = { name, price, noc, image };

    // Блокуємо форму на момент запиту
    const btn = addForm.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Saving...';

    try {
        if(editId){
          // Якщо є ID - це оновлення (PUT)
          await updateCardAPI(editId, itemData);
          delete addForm.dataset.editId;
        } else {
          // Якщо немає ID - це створення (POST)
          await createCardAPI(itemData);
        }
        
        addForm.reset();
        previewArea.innerHTML='';
        createTitle.textContent = 'Create card';
        location.hash = '#home';
    } catch (err) {
        alert('Error saving data');
        console.error(err);
    } finally {
        btn.disabled = false;
        btn.textContent = 'Submit';
    }
  });
 
  // Reset storage button (Тепер це просто перезавантаження списку з сервера)
  document.getElementById('reset_storage').textContent = "Reload from Server";
  document.getElementById('reset_storage').addEventListener('click', ()=>{
     fetchCards();
  });
 
  // Search
  quickSearchBtn.addEventListener('click', ()=>{ filter=quickSearch.value.trim(); renderList(); });
  quickSearch.addEventListener('keydown', e=>{ if(e.key==='Enter'){ e.preventDefault(); filter=quickSearch.value.trim(); renderList(); } });
 
  // Sort
  sortSelect.addEventListener('change', ()=>{ sortMode=sortSelect.value; renderList(); });
 
  // Drag & Drop (DELETE)
  deletePlace.addEventListener('dragover', ev=>{ ev.preventDefault(); ev.dataTransfer.dropEffect='move'; deletePlace.style.opacity='0.6'; });
  deletePlace.addEventListener('dragleave', ev=>{ deletePlace.style.opacity='1'; });
  
  deletePlace.addEventListener('drop', async ev=>{
    ev.preventDefault();
    deletePlace.style.opacity='1';
    const id = ev.dataTransfer.getData('text/plain');
    
    if(!id) return;

    // Підтвердження (опціонально)
    // if(!confirm('Delete item ' + id + '?')) return;

    // Виклик API для видалення
    await deleteCardAPI(id);
  });
 
  // Navigation buttons
  document.getElementById('nav_home').addEventListener('click', ()=>{ location.hash='#home'; });
  document.getElementById('nav_create').addEventListener('click', ()=>{ 
    location.hash='#create'; 
    createTitle.textContent = 'Create card'; 
    delete addForm.dataset.editId; // Очистка режиму редагування при переході
    addForm.reset();
    previewRender();
  });
 
  // Initial fetch from Server
  fetchCards();
 
})();