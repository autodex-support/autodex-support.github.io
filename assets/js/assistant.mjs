import {steps,CONSENT_VERSION,validateAnswer,formatBrief} from './assistant-schema.mjs';
import config from './assistant-config.mjs';

const lang=()=>document.documentElement.lang==='en'?1:0;
const t=(ru,en)=>lang()?en:ru;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const button=(text,action,cls='as-button')=>{const b=el('button',cls,text);b.type='button';b.addEventListener('click',action);return b;};
const answers={}; let step=0,editing=false,sending=false,receipt='',notice='',returnFocus=null;
let token='',widget=null,challengePromise=null,generation=0;
const configured=Boolean(config.endpoint&&config.turnstileSiteKey&&/^https:\/\//.test(config.endpoint));
const launcher=button('',open,'as-launcher');launcher.setAttribute('aria-haspopup','dialog');launcher.setAttribute('aria-controls','autodex-assistant');
const dialog=el('dialog','as-dialog');dialog.id='autodex-assistant';dialog.setAttribute('aria-labelledby','as-title');
const head=el('header','as-head');const logo=el('img');logo.src='/assets/img/autodex-studio-logo.png';logo.alt='';logo.width=40;logo.height=40;
const heading=el('div');const title=el('h2','', 'AutoDex');title.id='as-title';const subtitle=el('p');heading.append(title,subtitle);
const close=button('×',()=>dialog.close(),'as-close');head.append(logo,heading,close);
const body=el('div','as-body');dialog.append(head,body);document.body.append(launcher,dialog);
const hint=el('div','as-hint');const invite=button('',open,'as-invite');const dismiss=button('×',()=>hint.remove(),'as-dismiss');hint.append(invite,dismiss);
const hintTimer=setTimeout(()=>{if(!dialog.open)document.body.append(hint);},9000);

function labels(){launcher.textContent=t('Обсудить приложение','Plan your app');launcher.setAttribute('aria-label',t('Открыть помощника AutoDex','Open AutoDex assistant'));subtitle.textContent=t('Автосекретарь · заявка разработчику','Assistant · project enquiry');close.setAttribute('aria-label',t('Закрыть помощника','Close assistant'));dismiss.setAttribute('aria-label',t('Скрыть подсказку','Dismiss suggestion'));invite.textContent=t('Нужно приложение? Помогу описать идею.','Need an app? Let’s outline your idea.');}
function open(){clearTimeout(hintTimer);hint.remove();if(dialog.open)return;returnFocus=document.activeElement;dialog.showModal();document.body.classList.add('as-open');render();}
dialog.addEventListener('close',()=>{document.body.classList.remove('as-open');clearChallenge();if(returnFocus?.isConnected)returnFocus.focus();});
dialog.addEventListener('cancel',e=>{if(sending)e.preventDefault();});
dialog.addEventListener('click',e=>{if(e.target===dialog&&!sending){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
function clearChallenge(){generation++;token='';if(widget!==null&&window.turnstile){window.turnstile.remove(widget);widget=null;}}
function alertText(text){notice=text;const n=body.querySelector('.as-status');if(n)n.textContent=text;}
function footer(){const f=el('p','as-note');f.append(document.createTextNode(t('Оценку стоимости и сроков даст разработчик. ','The developer will discuss cost and timing. ')));const a=el('a','',t('Поддержка приложений','App support'));a.href='/support.html';f.append(a);body.append(f);}

function render(){
  clearChallenge();body.replaceChildren();labels();close.disabled=sending;
  if(receipt){
    body.append(el('p','as-success',t('Заявка отправлена разработчику в Telegram.','Your enquiry was sent to the developer on Telegram.')),el('p','as-note',t('Номер заявки: ','Enquiry reference: ')+receipt),el('p','',t('Он ответит по указанному вами контакту.','They will reply using the contact you provided.')));
    body.append(button(t('Закрыть','Close'),()=>dialog.close()),button(t('Новая заявка','New enquiry'),reset,'as-secondary'));return;
  }
  const status=el('p','as-status',notice);status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  if(step>=steps.length){renderReview(status);return;}
  const s=steps[step];
  body.append(el('p','as-progress',t('Вопрос ','Question ')+(step+1)+' / '+steps.length));
  if(step===0)body.append(el('p','as-intro',t('Я автоматический помощник. За несколько минут соберу вашу идею в заявку. Ответы остаются в открытой вкладке до отправки; при обновлении страницы они пропадут.','I’m an automated assistant. I’ll turn your idea into an enquiry in a few minutes. Answers stay in this open tab until submission; reloading clears them.')));
  if(step>0){const prev=steps[step-1];const history=el('div','as-history');history.append(el('span','',prev.label[lang()]),el('p','',answers[prev.id]||''));body.append(history);}
  const form=el('form','as-form');const label=el('label','as-question',s.question[lang()]);label.htmlFor='as-answer';form.append(label);
  if(s.hint){const help=el('p','as-note',s.hint[lang()]);help.id='as-help';form.append(help);}
  const input=el(s.max>180?'textarea':'input','as-input');input.id='as-answer';input.name=s.id;input.maxLength=s.max;input.required=true;input.value=answers[s.id]||'';
  if(s.hint)input.setAttribute('aria-describedby','as-help');
  if(input.tagName==='TEXTAREA')input.rows=3;else{input.type='text';input.autocomplete=s.id==='name'?'name':'off';}
  input.addEventListener('input',()=>{answers[s.id]=input.value;input.setCustomValidity('');});form.append(input);
  if(s.choices){const choices=el('div','as-choices');for(const text of s.choices[lang()])choices.append(button(text,()=>{input.value=text;answers[s.id]=text;input.setCustomValidity('');input.focus();},'as-choice'));form.append(choices);}
  const nav=el('div','as-actions');if(step>0)nav.append(button(t('Назад','Back'),()=>{step--;notice='';render();},'as-secondary'));
  const next=el('button','as-button',editing?t('Сохранить','Save'):step===steps.length-1?t('Проверить заявку','Review enquiry'):t('Далее','Next'));next.type='submit';nav.append(next);form.append(nav);
  form.addEventListener('submit',e=>{e.preventDefault();const value=input.value.trim();if(!validateAnswer(s,value)){input.setCustomValidity(s.id==='contact'?t('Укажите @username, email или телефон.','Enter @username, an email address or phone number.'):t('Заполните ответ в пределах указанной длины.','Enter an answer within the length limit.'));input.reportValidity();return;}answers[s.id]=value;step=editing?steps.length:step+1;editing=false;notice='';render();});
  body.append(form,status);footer();body.scrollTop=0;input.focus({preventScroll:true});
}

function reset(){if(sending)return;if(Object.keys(answers).length&&!receipt&&!window.confirm(t('Удалить ответы и начать заново?','Delete your answers and start again?')))return;for(const k of Object.keys(answers))delete answers[k];step=0;editing=false;receipt='';notice='';render();}
function renderReview(status){
  const reviewTitle=el('h3','as-question',t('Проверьте заявку','Review your enquiry'));reviewTitle.tabIndex=-1;
  body.append(reviewTitle,el('p','as-note',t('Ничего не отправлено. Можно изменить любой ответ.','Nothing has been sent yet. You can edit any answer.')));
  const summary=el('dl','as-summary');for(const s of steps){const row=el('div','as-summary-row');row.append(el('dt','',s.label[lang()]),el('dd','',answers[s.id]));const edit=button(t('Изменить','Edit'),()=>{step=steps.indexOf(s);editing=true;notice='';render();},'as-edit');edit.setAttribute('aria-label',t('Изменить: ','Edit: ')+s.label[lang()]);row.append(edit);summary.append(row);}body.append(summary);
  const consentLabel=el('label','as-consent');const consent=el('input');consent.type='checkbox';consent.id='as-consent';const consentText=el('span');consentText.append(document.createTextNode(t('Согласен на обработку указанных данных Лазаревым Александром Владимировичем (AutoDex) для ответа на заявку и их передачу через Cloudflare в Telegram. ','I agree to Aleksandr Vladimirovich Lazarev (AutoDex) processing these details to respond to my enquiry and sending them through Cloudflare to Telegram. ')));const privacy=el('a','',t('Политика и условия отправки','Privacy and submission details'));privacy.href='/privacy.html#assistant';privacy.target='_blank';privacy.rel='noopener';consentText.append(privacy);consentLabel.append(consent,consentText);body.append(consentLabel);
  const trap=el('input','as-trap');trap.name='company_website';trap.tabIndex=-1;trap.autocomplete='off';trap.setAttribute('aria-hidden','true');body.append(trap);
  const challenge=el('div','as-challenge');body.append(challenge);
  const send=button(t('Отправить заявку','Send enquiry'),submit);send.disabled=true;
  const nav=el('div','as-actions');nav.append(send,button(t('Начать заново','Start over'),reset,'as-secondary'));body.append(nav,status);
  const copy=button(t('Скопировать заявку','Copy enquiry'),async()=>{try{await navigator.clipboard.writeText(formatBrief(answers,lang()?'en':'ru'));alertText(t('Текст скопирован.','Text copied.'));}catch{alertText(t('Копирование недоступно. Выделите текст заявки вручную.','Clipboard unavailable. Select and copy the enquiry text manually.'));}},'as-secondary');body.append(copy);
  if(!configured){body.append(el('p','as-preview',t('Предпросмотр: доставка ещё не подключена. Заявка никуда не отправится.','Preview: delivery is not connected yet. No enquiry will be sent.')));consent.disabled=true;}
  consent.addEventListener('change',()=>{clearChallenge();challenge.replaceChildren();send.disabled=true;if(consent.checked)loadChallenge(challenge,send);});
  footer();reviewTitle.focus({preventScroll:true});body.scrollTop=0;
  async function submit(){
    if(sending||!consent.checked||!token||!configured)return;
    sending=true;send.disabled=true;close.disabled=true;for(const b of body.querySelectorAll('button,input'))b.disabled=true;
    alertText(t('Отправляю заявку…','Sending your enquiry…'));
    const payload={answers:{...answers},lang:lang()?'en':'ru',consent:true,consentVersion:CONSENT_VERSION,company:trap.value,turnstileToken:token};
    try {
      const response=await fetch(config.endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(25000)});
      const result=await response.json();
      if(response.ok&&result.ok===true&&typeof result.receipt==='string'){
        receipt=result.receipt;for(const k of Object.keys(answers))delete answers[k];notice='';
      }else if(result.code==='rate_limit')notice=t('Слишком много попыток. Подождите минуту и попробуйте снова. Ответы сохранены в этом окне.','Too many attempts. Wait a minute and retry. Your answers remain in this window.');
      else if(result.code==='challenge')notice=t('Проверка истекла. Подтвердите согласие и пройдите проверку ещё раз.','Verification expired. Confirm consent and complete verification again.');
      else if(result.code==='delivery_unknown')notice=t('Не удалось подтвердить доставку. Заявка могла дойти. Не отправляйте её повторно сразу; можно связаться с @Autodex19.','Delivery could not be confirmed. It may have arrived. Avoid an immediate duplicate; contact @Autodex19 if needed.');
      else notice=t('Отправка не завершена. Ответы сохранены в этом окне. Попробуйте позже или скопируйте заявку и напишите @Autodex19.','Sending did not complete. Answers remain here. Try later or copy the enquiry and contact @Autodex19.');
    }catch{notice=t('Нет подтверждения доставки: возможно, связь прервалась уже после отправки. Ответы сохранены. Можно уточнить у @Autodex19.','Delivery is unconfirmed: the connection may have failed after sending. Answers are preserved. You can check with @Autodex19.');}
    finally{sending=false;render();}
  }
}

async function loadChallenge(container,send){
  const run=generation;
  try{
    if(!window.turnstile){
      if(!challengePromise)challengePromise=new Promise((resolve,reject)=>{
        const script=el('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;script.onload=resolve;script.onerror=()=>{script.remove();challengePromise=null;reject(new Error('load'));};document.head.append(script);
      });
      await challengePromise;
    }
    if(run!==generation||!dialog.open||!container.isConnected)return;
    widget=window.turnstile.render(container,{sitekey:config.turnstileSiteKey,action:'lead',theme:'light',language:lang()?'en':'ru',callback:value=>{if(run!==generation||!dialog.open)return;token=value;send.disabled=false;},'expired-callback':()=>{if(run!==generation)return;token='';send.disabled=true;},'error-callback':()=>{if(run!==generation)return;token='';send.disabled=true;alertText(t('Проверка недоступна. Снимите и снова отметьте согласие или попробуйте позже.','Verification unavailable. Toggle consent to retry or try later.'));}});
  }catch{if(run===generation)alertText(t('Не удалось загрузить защиту от спама. Проверьте соединение и попробуйте снова.','Could not load spam protection. Check your connection and retry.'));}
}
new MutationObserver(()=>{labels();if(dialog.open&&!sending)render();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
labels();
