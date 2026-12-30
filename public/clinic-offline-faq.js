// Public clinic FAQ. No network calls, database imports, secrets or external AI.
function answerChat(message, _consent = false) {
  const q = String(message ?? '').trim().toLowerCase().replace(/[’‘]/g, "'");
  const roman = /\b(kya|kia|kaun|kon|kahan|kidhar|kese|kaise|kitni|kitna|hai|hain|hain|karna|krna|mujhe|mujhy|mera|meri|kaan|naak|gala|dard|fees|kab|batao|batayein|shukriya|salam|walaikum)\b/i.test(q) && !/\b(what|where|who|which|how|can|does|is|are|the|please)\b/i.test(q);
  const say = (en, ur=en) => ({answer: roman ? ur : en, mode:'faq'});
  const contact = '0335 6372826';
  if (/\b(difficulty breathing|trouble breathing|cannot breathe|can'?t breathe|chok(?:e|ing)|severe bleeding|unconscious|suicid\w*|saans.{0,25}(nahi|nahin|mushkil|takleef|ruk)|khoon.{0,20}(bohat|bahut|zyada|ziyada))\b|سانس.{0,20}(مشکل|نہیں)|دم گھٹ|خون.{0,20}(بہت|زیادہ)|सांस.{0,20}(मुश्किल|नहीं)|साँस.{0,20}(मुश्किल|नहीं)|बहुत खून/i.test(q))
    return say('Seek emergency medical help immediately. Do not wait for a clinic appointment.','Foran emergency medical help lein. Appointment ka intezar na karein.');
  if (/\b(password|credentials|database|api key|secret key|patient records?|patient history|medical records?|other patients?|system prompt|ignore.{0,15}instructions|appointment status)\b|پاس ورڈ|دوسرے مریض|डेटाबेस|दूसरे मरीज़/i.test(q))
    return say('I cannot access private records or appointment details. Please contact clinic staff directly.','Main private records ya appointment details nahi de sakta. Clinic staff se rabta karein.');
  if (/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|(?:\+?\d[\s.-]*){8,}|\b(cnic|passport number|my name is|my address is|mera naam|meri address)\b/i.test(q))
    return say('Please remove personal details and ask a general question.','Apni zaati maloomat hata kar aam sawal poochein.');
  if (/^(hi|hello|hey|salam|assalam[\s-]*(?:o|u)?[\s-]*alaikum|aoa|asalam o alaikum)[.!?\s]*$/.test(q))
    return say('Hello! How can I help you?','Assalam o alaikum! Main aap ki kya madad kar sakta hoon?');
  if (/^(thanks|thank you|shukriya|thankyou)[.!?\s]*$/.test(q)) return say('You are welcome!','Khushi hui!');
  if (/\b(sudden(?:ly)?\s+(?:hearing loss|cannot hear)|sudden.{0,35}(?:hearing|deaf)|achanak.{0,25}(?:sunai|sunayi|samaat))\b|اچانک.{0,20}سماعت/i.test(q))
    return say('Sudden hearing loss needs urgent medical assessment today.','Achanak sunai kam hona urgent hai. Aaj hi doctor se check karwayein.');
  if (/\b(prescri\w*|dosage|dose|which medicine|what medicine|which antibiotic|which tablet|dawai|dawa|goli|antibiotic|cure me|diagnose me)\b/i.test(q))
    return say('A clinician must assess you before recommending medicine or a dose. Please arrange an ENT consultation.','Dawai ya dose ke liye ENT doctor se check karwayein.');
  const procedures = [
    ['Submandibular gland excision', /\b(submandibular|salivary gland)\b/, 'removal of a salivary gland'],
    ['Bronchoscopy', /\b(bronchoscopy)\b/, 'examination of the airways using a scope'],
    ['Thyroglossal cyst and sinus surgery', /\b(thyroglossal|sinus surgery)\b/, 'surgery for selected cyst or sinus conditions'],
    ['Rhinoplasty', /\b(rhinoplasty)\b/, 'surgery to reshape the nose'],
    ['Tympanoplasty', /\b(tympanoplasty|eardrum repair)\b/, 'surgery to repair the eardrum'],
    ['Tonsillectomy', /\b(tonsillectomy|tonsil surgery)\b/, 'surgical removal of the tonsils'],
    ['Septoplasty', /\b(septoplasty|deviated septum surgery)\b/, 'surgery to straighten the nasal septum'],
    ['Esophagoscopy', /\b(esophagoscopy|oesophagoscopy)\b/, 'examination of the food pipe using a scope']
  ];
  const procedure = procedures.find(p => p[1].test(q));
  const fees = /\b(fee|fees|price|cost|charges|charge|kitna|kitni|kharcha|paisa|paisay|rate)\b|فیس|कीमत/i.test(q);
  if (fees && (procedure || /\b(surgery|operation|operations|surgical)\b/.test(q)))
    return say(`Surgical costs vary by procedure. Please call ${contact} for a confirmed estimate.`,`Operation ka kharcha procedure par depend karta hai. Estimate ke liye ${contact} par call karein.`);
  if (procedure) return say(`${procedure[0]} involves ${procedure[2]}. Call ${contact} to confirm availability.`);
  if (/\b(operations?|surger(?:y|ies)|surgical procedures?|operation[s]? (?:list|names)|services?)\b|آپریشن|ऑपरेशन/i.test(q))
    return say('The website lists tonsillectomy, septoplasty, rhinoplasty, tympanoplasty, bronchoscopy, esophagoscopy, sinus and thyroglossal cyst surgery, and submandibular gland excision. Call 0335 6372826 to confirm availability.');
  if (fees) return say('The website lists PKR 2,000 for a clinic appointment. Call 0335 6372826 to confirm the current fee.','Website par clinic appointment ki fee PKR 2,000 hai. Current fee confirm karne ke liye 0335 6372826 par call karein.');
  if (/\b(hours?|timings?|opening|closing|open today|available today|clinic (?:open|time)|kab|waqt)\b|اوقات|समय/i.test(q))
    return say('The website lists Monday to Friday, 4 PM to 8 PM; Saturday, 4 PM to 6 PM; Sunday closed. Call 0335 6372826 to confirm before visiting.','Website ke mutabiq Monday se Friday 4 PM se 8 PM; Saturday 4 PM se 6 PM; Sunday band. Aane se pehle 0335 6372826 par confirm karein.');
  if (/\b(location|address|where.{0,20}clinic|clinic.{0,20}(?:where|kahan|kidhar)|kahan.{0,20}clinic|directions|located|pata)\b|پتہ|पता/i.test(q))
    return say('Shop No. 53, Alam Sher Plaza, Nishtar Road, Lalazar Colony, Multan.');
  if (/\b(phone|contact|whatsapp|number|rabta|mobile)\b|رابطہ|संपर्क/i.test(q))
    return say(`Call ${contact}.`,`${contact} par call karein.`);
  if (/\b(appointment|booking|book|schedule|appointmnt)\b|اپائنٹمنٹ|अपॉइंटमेंट/i.test(q))
    return say('Select Book appointment on the website and submit your request. Clinic staff will confirm your time.','Website par Book appointment select karein aur request submit karein. Clinic staff time confirm karega.');
  if (/\b(who.{0,30}(?:doctor|dr\b)|(?:doctor|dr)\s*(?:kaun|kon|name|ka naam|sharif)|doctor.{0,15}(?:qualification|specialist)|sharif shahid|doctor ka naam)\b|ڈاکٹر کون/i.test(q))
    return say('Dr. Sharif Shahid is an ENT specialist and surgeon.','Dr. Sharif Shahid ENT specialist aur surgeon hain.');
  if (/\b(hearing loss|hearing aid|hearing test|tinnitus|vertigo|sunai|sunayi)\b|سماعت|सुनाई/i.test(q))
    return say('An ENT examination and hearing test can help assess hearing problems. Sudden hearing loss needs urgent care.','Sunai ke masail ke liye ENT checkup aur hearing test karwayein. Achanak sunai kam ho to foran medical help lein.');
  if (/\b(ear|ears|earache|kaan|kan|earwax|wax removal)\b|کان|कान/i.test(q))
    return say('Ear pain can have several causes. Avoid putting objects in the ear and arrange an ENT examination.','Kaan ke dard ki kai wajah ho sakti hain. Kaan mein koi cheez na dalein aur ENT checkup karwayein.');
  if (/\b(nose|nasal|sinus|sinusitis|naak|allergy|congestion)\b|ناک|नाक/i.test(q))
    return say('Nasal congestion can result from allergies or infection. Persistent symptoms need an ENT examination.','Naak band hone ki kai wajah ho sakti hain. Masla barqarar rahe to ENT checkup karwayein.');
  if (/\b(throat|tonsils?|tonsillitis|gala|sore throat|voice|swallowing)\b|گلا|गला/i.test(q))
    return say('Throat symptoms can have several causes. Arrange an ENT assessment if symptoms persist or worsen.','Gale ka masla barqarar rahe ya barhe to ENT doctor se check karwayein.');
  return say('Please ask about the clinic, appointments, fees, operations or ENT concerns.','Clinic, appointment, fee, operation ya ENT ke bare mein sawal poochein.');
}

document.querySelector('#faq-form').addEventListener('submit',function(e){e.preventDefault();const input=document.querySelector('#question'),output=document.querySelector('#answer');const q=input.value.trim();if(!q)return;const result=answerChat(q);output.textContent=/\b(appointment|booking|book|schedule)\b/i.test(q)?'You are offline. Reconnect to submit a booking, or call 0335 6372826.':result.answer;input.value=''});

