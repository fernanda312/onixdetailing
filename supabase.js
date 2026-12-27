/* Supabase partilhado SITIDY — site=onixdetailing. Chave publishable pública (como nos outros sites).
   Se as policies RLS ainda não tiverem 'onixdetailing', as escritas falham e o fluxo local
   do site continua a funcionar (registo guardado no aparelho). */
const SB_URL='https://ebinlqzyeisityniwjwd.supabase.co';
const SB_KEY='sb_publishable_g-R4BDd6LBR1qf9T7-tVEQ_hHpawejQ';
const SITE='onixdetailing';
const SB_BRAND='ÓNIX';
async function api(p,m,b,t,prefer){let r=await fetch(SB_URL+p,{method:m,headers:{apikey:SB_KEY,Authorization:'Bearer '+(t||SB_KEY),'Content-Type':'application/json',Prefer:prefer||'return=minimal'},body:b?JSON.stringify(b):undefined});let x=await r.text();let j=null;try{j=x?JSON.parse(x):null}catch(e){}if(!r.ok)throw new Error((j&&(j.message||j.msg||j.error_description||j.hint))||x||r.status);return j;}
function sbNum(){let d=new Date();return 'ONX-'+d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')+'-'+Math.random().toString(36).slice(2,6).toUpperCase();}
function sbToken(){return localStorage.getItem('onix_token')||''}
function sbEmail(){return localStorage.getItem('onix_email')||''}
function sbLogado(){var t=sbToken();if(!t)return false;try{var p=JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));if(p.exp&&p.exp*1000>Date.now())return true;}catch(e){}localStorage.removeItem('onix_token');localStorage.removeItem('onix_email');return false}
async function sbAuth(email,senha,criar,nome,telefone){
  var r=await api('/auth/v1/'+(criar?'signup':'token?grant_type=password'),'POST',criar?{email:email,password:senha,data:{name:nome||'',phone:telefone||''}}:{email:email,password:senha});
  if(r&&r.access_token){localStorage.setItem('onix_token',r.access_token);localStorage.setItem('onix_email',email.toLowerCase());return true;}
  return false; /* conta criada a aguardar confirmação por e-mail */
}
function sbSair(){localStorage.removeItem('onix_token');localStorage.removeItem('onix_email');}
async function sbSaveOrder(o){let n=sbNum();
  await api('/rest/v1/site_orders','POST',{site:SITE,order_number:n,customer_name:o.name||'',phone:o.phone||'',email:o.email||sbEmail(),address:o.address||'Maputo',payment_method:o.pay||'M-Pesa/e-Mola',items:o.items||[],subtotal:o.total||0,total:o.total||0,status:'pendente',notes:o.notes||''},sbToken());
  try{if(o.payPhone)await api('/rest/v1/site_payments','POST',{site:SITE,order_number:n,provider:o.pay||'M-Pesa/e-Mola',phone:o.payPhone,amount:o.total||0,status:'pendente'},sbToken());
  await api('/rest/v1/rpc/upsert_site_customer','POST',{p_site:SITE,p_name:o.name||'',p_email:o.email||sbEmail(),p_phone:o.phone||'',p_address:o.address||'Maputo'});}catch(e){}
  return n;}
function sbConv(){if(!/^[0-9a-f-]{36}$/.test(localStorage.getItem('onix_conv')||''))localStorage.setItem('onix_conv',crypto.randomUUID());return localStorage.getItem('onix_conv');}
async function sbChatSend(texto){await api('/rest/v1/site_chat_messages','POST',{site:SITE,conversation_id:sbConv(),sender:'cliente',message:(sbEmail()||'Cliente')+': '+texto},sbToken());}
async function sbChatLoad(){return await api('/rest/v1/rpc/get_site_chat_messages','POST',{p_site:SITE,p_conversation:sbConv()});}
async function sbMyOrders(){return await api('/rest/v1/site_orders?site=eq.'+SITE+'&email=eq.'+encodeURIComponent(sbEmail())+'&order=created_at.desc&limit=30','GET',null,sbToken());}
async function sbAdminData(){var o=await api('/rest/v1/site_orders?site=eq.'+SITE+'&order=created_at.desc&limit=50','GET',null,sbToken());
  var c=[];try{c=await api('/rest/v1/site_chat_messages?site=eq.'+SITE+'&order=created_at.desc&limit=50','GET',null,sbToken());}catch(e){}
  return {orders:o||[],chat:c||[]};}
const SB_ADMIN='rafaelcosta.884@outlook.com';
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
