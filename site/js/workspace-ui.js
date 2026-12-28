/* Progressive disclosure for the existing workspace cards.
   It only changes presentation; all controls remain in the DOM and keep their IDs. */
(()=>{
 'use strict';
 const workspace=document.getElementById('workspace');
 if(!workspace)return;
 const cards=[...workspace.querySelectorAll('.ws-card')];
 const expandable=[];
 cards.forEach((card,index)=>{
  const heading=[...card.children].find(node=>node.tagName==='H3');
  if(!heading||heading.querySelector('.ws-card-toggle'))return;
  const label=heading.textContent.trim();
  const button=document.createElement('button');
  button.type='button';
  button.className='ws-card-toggle';
  button.setAttribute('aria-expanded','true');
  button.setAttribute('aria-label',(label||'بخش')+'؛ باز و بسته کردن');
  while(heading.firstChild)button.appendChild(heading.firstChild);
  heading.appendChild(button);
  button.addEventListener('click',()=>{
   const collapsed=card.classList.toggle('is-collapsed');
   button.setAttribute('aria-expanded',String(!collapsed));
  });
  expandable.push({card,button});
 });
 const head=workspace.querySelector('.workspace-head');
 if(!head||head.querySelector('#ws-layout-density'))return;
 const density=document.createElement('button');
 density.type='button';
 density.id='ws-layout-density';
 density.className='ws-layout-density';
 density.textContent='نمای خلوت';
 density.setAttribute('aria-pressed','false');
 density.setAttribute('aria-label','جمع‌کردن یا بازکردن همه بخش‌های پنل');
 density.addEventListener('click',()=>{
  const compact=density.getAttribute('aria-pressed')!=='true';
  density.setAttribute('aria-pressed',String(compact));
  density.textContent=compact?'نمای کامل':'نمای خلوت';
  expandable.forEach(({card,button})=>{
   card.classList.toggle('is-collapsed',compact);
   button.setAttribute('aria-expanded',String(!compact));
  });
 });
 head.appendChild(density);
})();
