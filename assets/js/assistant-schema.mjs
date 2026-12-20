export const CONSENT_VERSION = '2026-12-19-assistant';
export const steps = [
  {id:'kind', max:100, label:['Задача','Project type'], question:['Что хотите сделать?','What would you like to build?'], choices:[['Новое приложение','Доработать приложение','Пока только идея'],['A new app','Improve an existing app','Explore an idea']]},
  {id:'idea', max:450, label:['Идея','Idea'], question:['Какой теме посвящено приложение и какую задачу оно решает?','What is the app about and what problem does it solve?'], hint:['Например: учёт заказов для небольшой мастерской.','For example: order tracking for a small workshop.']},
  {id:'audience', max:200, label:['Пользователи','Users'], question:['Кто будет пользоваться приложением?','Who will use the app?'], choices:[['Клиенты','Сотрудники','Для личного использования','Широкая аудитория'],['Customers','Employees','Personal use','General public']]},
  {id:'features', max:650, label:['Главные функции','Key features'], question:['Какие 3–5 функций нужны в первую очередь?','Which 3–5 features matter most?'], hint:['Например: список заказов, фото, статусы, напоминания. Можно описать своими словами.','For example: orders, photos, statuses and reminders. Describe them in your own words.']},
  {id:'platform', max:100, label:['Платформа','Platform'], question:['Где должно работать приложение?','Where should the app run?'], choices:[['Android','Android и iPhone','Телефон и браузер','Нужна рекомендация'],['Android','Android and iPhone','Mobile and browser','Please recommend']]},
  {id:'materials', max:300, label:['Материалы и примеры','Materials and examples'], question:['Уже есть дизайн, сайт, похожее приложение или готовые материалы?','Do you have a design, website, reference app or materials?'], hint:['Можно указать ссылку. Пароли, документы и закрытые данные сюда не присылайте.','You can include a link. Do not enter passwords, documents or confidential data.'], choices:[['Пока ничего нет','Есть сайт','Есть дизайн','Есть приложение'],['Nothing yet','A website','A design','An existing app']]},
  {id:'timeline', max:120, label:['Сроки','Timing'], question:['Когда нужен первый рабочий вариант?','When do you need the first working version?'], choices:[['В ближайший месяц','Через 2–3 месяца','Сроки обсуждаем'],['Within a month','In 2–3 months','Flexible']]},
  {id:'budget', max:120, label:['Бюджет','Budget'], question:['Какой бюджет планируете? Если пока не знаете — так и укажите.','What budget do you have in mind? It is fine if you do not know yet.'], choices:[['Нужна предварительная оценка'],['I need an initial estimate']]},
  {id:'name', max:80, label:['Имя','Name'], question:['Как к вам обращаться?','What should we call you?']},
  {id:'contact', max:180, label:['Контакт','Contact'], question:['Куда разработчику ответить: Telegram, почта или телефон?','Where can the developer reply: Telegram, email or phone?'], hint:['Укажите один контакт: @username, email или номер с кодом страны.','Enter one contact: @username, email or phone with country code.']}
];
export function validContact(value) {
  return /^@[a-z\d_]{5,32}$/i.test(value) || /^https:\/\/t\.me\/[a-z\d_]{5,32}\/?$/i.test(value) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || (/^\+?[\d\s()-]+$/.test(value) && value.replace(/\D/g,'').length >= 7 && value.replace(/\D/g,'').length <= 15);
}
export function validateAnswer(step, value) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= step.max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value) && (step.id !== 'contact' || validContact(value.trim()));
}
export function validatePayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body) || body.consent !== true || body.consentVersion !== CONSENT_VERSION || !['ru','en'].includes(body.lang) || body.company !== '' || typeof body.turnstileToken !== 'string' || body.turnstileToken.length < 1 || body.turnstileToken.length > 2048) return false;
  const answers=body.answers;
  return answers && typeof answers === 'object' && !Array.isArray(answers) && Object.keys(answers).length === steps.length && steps.every(s => Object.hasOwn(answers,s.id) && validateAnswer(s,answers[s.id]));
}
export function formatBrief(answers, language = 'ru') {
  const l=language==='en'?1:0;
  return (l?'AutoDex — app enquiry':'AutoDex — заявка на приложение')+'\n\n'+steps.map(s=>s.label[l]+':\n'+answers[s.id].trim()).join('\n\n');
}
