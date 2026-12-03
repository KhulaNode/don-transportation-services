const services=[['Airport Transfers','Reliable airport pickup and drop-off services.','M3 12h18l-3-6H6z M3 12v6h18v-6 M6 18v3 M18 18v3 M6 15h2 M16 15h2'],['Daily Shuttle Services','Convenient transport for individuals and groups.','M3 20v-3a5 5 0 0 1 10 0v3 M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M16 4a4 4 0 0 1 0 8 M17 14a5 5 0 0 1 4 5v1'],['Long Distance Travel','Comfortable intercity travel to key destinations.','M5 3a3 3 0 0 0-3 3c0 3 3 6 3 6s3-3 3-6a3 3 0 0 0-3-3 M19 12a3 3 0 0 0-3 3c0 3 3 6 3 6s3-3 3-6a3 3 0 0 0-3-3 M5 14h6a3 3 0 0 0 0-6h5'],['Parcel Delivery','Secure goods and parcel delivery services.','M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10 M7 5l10 4'],['Door-to-Door Service','Personalised transport and delivery at your convenience.','M2 11L12 3l10 8 M5 9v12h14V9 M10 21v-7h4v7']];
const cards=document.querySelector('#service-cards'),select=document.querySelector('#service');services.forEach(([name,description,path])=>{const article=document.createElement('article');article.innerHTML=`<h3>${name}</h3><p>${description}</p><a href="#booking">Enquire</a>`;article.querySelector('a').addEventListener('click',()=>select.value=name);cards.append(article);select.add(new Option(name,name));});document.querySelectorAll('[data-destination]').forEach(a=>a.addEventListener('click',()=>document.querySelector('#destination').value=a.dataset.destination));const menu=document.querySelector('.menu'),nav=document.querySelector('nav');menu.addEventListener('click',()=>{menu.setAttribute('aria-expanded',String(nav.classList.toggle('open')))});nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false')}));const date=document.querySelector('[name=date]');const now=new Date();date.min=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;document.querySelector('#booking-form').addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const status = document.querySelector('#form-status');
  button.disabled = true;
  button.textContent = 'Sending…';
  status.hidden = true;
  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Unable to send your enquiry.');
    status.textContent = result.message;
    status.style.color = '#155724';
    form.reset();
  } catch (error) {
    status.textContent = error.message || 'We could not send your enquiry. Please call or WhatsApp us instead.';
    status.style.color = '#a12a2a';
  } finally {
    status.hidden = false;
    button.disabled = false;
    button.textContent = 'Send enquiry';
  }
});document.querySelector('#year').textContent=now.getFullYear();
