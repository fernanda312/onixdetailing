
/* ÓNIX Detailing — camada funcional (fecho SITIDY): conta real Supabase, reserva/chat
   ligados ao Supabase partilhado (site=onixdetailing) com registo local de reserva se o
   RLS ainda não tiver o slug. Design/textos aprovados intactos. */
(function(){
  localStorage.removeItem('onix_users'); /* senhas locais antigas nunca ficam guardadas */
  if(!sbLogado())localStorage.removeItem('onix_session');
  const bd=$('bkDate');if(bd)bd.min=new Date().toISOString().slice(0,10);
  function setSession(name,email,phone){localStorage.setItem('onix_session',JSON.stringify({name:name,email:email,phone:phone||''}));}
  $('#regForm').onsubmit=async function(e){e.preventDefault();
    const name=$('#rgName').value.trim(),phone=$('#rgPhone').value.trim(),email=$('#rgEmail').value.trim().toLowerCase(),pass=$('#rgPass').value;
    if(pass.length<6){$('#contaMsg').textContent='Senha com pelo menos 6 caracteres.';return;}
    try{const ok=await sbAuth(email,pass,true,name,phone);
      if(!ok){$('#contaMsg').textContent='Conta criada. Confirme no seu e-mail e depois entre.';return;}
      setSession(name,email,phone);renderConta();
    }catch(err){$('#contaMsg').textContent='Não foi possível criar conta: '+err.message;}
  };
  $('#loginForm').onsubmit=async function(e){e.preventDefault();
    const email=$('#liEmail').value.trim().toLowerCase(),pass=$('#liPass').value;
    try{const ok=await sbAuth(email,pass,false);if(!ok)throw new Error('sem sessão');
      const old=user();setSession(old&&old.email===email?old.name:email.split('@')[0],email,old&&old.email===email?old.phone:'');
      renderConta();
    }catch(err){$('#contaMsg').textContent='E-mail ou senha incorretos.';}
  };
  $('#logoutBtn').onclick=function(){sbSair();localStorage.removeItem('onix_session');renderConta();};
  const renderContaOrig=renderConta;
  window.renderConta=function(){renderContaOrig();const u=user();if(!u||!sbLogado())return;
    sbMyOrders().then(rows=>{if(rows&&rows.length)$('#histList').innerHTML=rows.map(r=>`<div class="hist"><b>${esc((r.items||[]).map(i=>i.nome).join(', '))}</b><br>${esc(r.order_number)} · ${mt(r.total)}<br>Estado: ${esc(r.status)}</div>`).join('');}).catch(()=>{});
    sbChatLoad().then(rows=>{if(rows&&rows.length)$('#chatMsg').innerHTML=rows.map(r=>`<div class="hist"><b>${r.sender==='admin'?'ÓNIX':'Você'}:</b> ${esc(String(r.message).replace(/^[^:]+:\s/,''))}</div>`).join('');}).catch(()=>{});
  };
  $('#chatForm').onsubmit=async function(e){e.preventDefault();const u=user();
    if(!u||!sbLogado()){openConta('Entre ou crie conta para falar connosco.');return;}
    const txt=$('#chatTxt').value.trim();if(!txt)return;
    db.msgs=[...db.msgs,{email:u.email,name:u.name,txt:txt,at:new Date().toISOString()}];
    $('#chatTxt').value='';
    try{await sbChatSend(txt);$('#chatMsg').textContent='Mensagem enviada. Respondemos em breve.';}catch(err){queuePending({tipo:'chat',texto:txt,erro:err.message});$('#chatMsg').textContent='Mensagem guardada neste aparelho. Envio pendente.';}
  };
  $('#bookForm').onsubmit=async function(e){e.preventDefault();const u=user();
    if(!u||!sbLogado()){openConta('Entre ou crie conta para confirmar a reserva.');return;}
    const packName=$('#bkPack').value,car=$('#bkCar').value.trim(),date=$('#bkDate').value,time=$('#bkTime').value,note=$('#bkNote').value.trim();
    if(!packName||!car||!date||!time){$('#bookMsg').textContent='Escolha o pacote, o carro, o dia e a hora.';return;}
    if(new Date(date+'T'+time.replace('h',':')+':00')<=new Date()){$('#bookMsg').textContent='Escolha um dia e hora futuros.';return;}
    const pack=PACKS.find(p=>packName.startsWith(p.name));
    db.books=[...db.books,{email:u.email,name:u.name,phone:u.phone,pack:packName,car:car,date:date,time:time,note:note,status:'Pendente de confirmação'}];
    e.target.reset();
    try{await sbSaveOrder({name:u.name,email:u.email,phone:u.phone||'',address:'Reserva no estúdio',pay:'No local',
      items:[{nome:'Reserva: '+(pack?pack.name:packName)+' — '+date+' '+time+' · '+car,qty:1,preco:pack?pack.price:0}],
      total:pack?pack.price:0,notes:'Reserva '+date+' '+time+' · Carro: '+car+(note?' · '+note:'')});
      $('#bookMsg').textContent='Reserva registada. Vamos confirmar consigo no chat da sua conta.';
    }catch(err){queuePending({tipo:'reserva',pack:packName,date:date,time:time,car:car,erro:err.message});$('#bookMsg').textContent='Reserva guardada neste aparelho. O envio para o estúdio ficou pendente.';}
  };
  /* admin protegido: e-mail da proprietária + senha Supabase, fora do menu público */
  const af=$('#adminForm');
  if(af&&!$('#adEmail')){const inp=document.createElement('input');inp.id='adEmail';inp.type='email';inp.placeholder='E-mail da proprietária';inp.required=true;
    af.insertBefore(inp,$('#adPass'));$('#adPass').placeholder='Senha';}
  af.onsubmit=async function(e){e.preventDefault();
    const email=($('#adEmail')?$('#adEmail').value:'').trim().toLowerCase(),pass=$('#adPass').value;
    if(email!==SB_ADMIN){$('#adminMsg').textContent='Acesso reservado à proprietária.';return;}
    try{const ok=await sbAuth(email,pass,false);if(!ok)throw new Error('sem sessão');
      setSession('Admin',email,'');
      af.style.display='none';$('#adminMsg').textContent='';
      let html='';
      try{const d=await sbAdminData();
        html='<h3 style="margin:14px 0 10px">Reservas ('+d.orders.length+')</h3>'+(d.orders.length?d.orders.map(r=>`<div class="hist"><b>${esc((r.items||[]).map(i=>i.nome).join(', '))}</b><br>${esc(r.customer_name)} · ${esc(r.phone||'')}<br>${esc(r.order_number)} · ${mt(r.total)} · ${esc(r.status)}<br>${esc(r.notes||'')}</div>`).join(''):'<div class="hist">Sem reservas.</div>')
        +'<h3 style="margin:18px 0 10px">Mensagens ('+d.chat.length+')</h3>'+(d.chat.length?d.chat.map(r=>`<div class="hist"><b>${esc(r.sender)}:</b> ${esc(r.message)}</div>`).join(''):'<div class="hist">Sem mensagens.</div>');
      }catch(err){const b=db.books,m=db.msgs;
        html='<h3 style="margin:14px 0 10px">Reservas neste aparelho ('+b.length+')</h3>'+(b.length?b.map((x,i)=>`<div class="hist"><b>${esc(x.pack)}</b><br>${esc(x.name)} · ${esc(x.phone||'')}<br>${esc(x.car)} · ${esc(x.date)} às ${esc(x.time)}<br>${esc(x.note||'')}</div>`).join(''):'<div class="hist">Sem reservas.</div>')
        +'<h3 style="margin:18px 0 10px">Mensagens ('+m.length+')</h3>'+(m.length?m.map(x=>`<div class="hist"><b>${esc(x.name)}</b> (${esc(x.email)})<br>${esc(x.txt)}</div>`).join(''):'<div class="hist">Sem mensagens.</div>');}
      $('#adminData').innerHTML=html;
    }catch(err){$('#adminMsg').textContent='E-mail ou senha incorretos.';}
  };
  function queuePending(x){try{var p=JSON.parse(localStorage.getItem('onixdetailing_sb_pendente')||'[]');p.push(x);localStorage.setItem('onixdetailing_sb_pendente',JSON.stringify(p));}catch(e){}}
})();
