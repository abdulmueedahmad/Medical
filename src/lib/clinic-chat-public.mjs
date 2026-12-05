const allowed=new Set(('a an the is are do does can could would should i we you me my your our to for of in at on and or what when where which who how much many cost fee fees charge charges price consultation visit visiting appointment appointments book booking reserve schedule available availability day days time times hours opening closing open close monday tuesday wednesday thursday friday saturday sunday morning evening today tomorrow clinic doctor dr specialist service services operation operations treatment treatments location address directions find reach phone contact number call help details tell please need want know get go there here hi hello thanks kya kia kaise kese kahan kidhar kab kitna kitni kon kaun hai hain ho ka ki ke ko se mein main me par tak aur ya aap mujhe mujhy batao bataye bataen karna krna mil sakta sakti hota hoti waqat waqt timing timings fee fees doctor clinic appointment book booking rabta pata فیس کلینک ڈاکٹر کہاں کب کتنی کتنا ہے ہیں کیا کون وقت اوقات پتہ نمبر فون رابطہ بکنگ اپائنٹمنٹ کیسے اور یا میں کی کا کے سے پر تک معلومات بتائیں फीस क्लिनिक डॉक्टर कहाँ कब कितनी कितना है हैं क्या कौन समय पता नंबर संपर्क बुकिंग अपॉइंटमेंट कैसे और या में का की के से पर बताएं').split(/\s+/));
export function publicClinicQuestion(message){
 if(typeof message!=='string'||message.length>220)return null;
 const normalized=message.normalize('NFKC').toLowerCase().trim();
 if(!normalized||!/^[\p{L}\p{M}\s?!.,]+$/u.test(normalized))return null;
 const words=normalized.replace(/[?!.,]/g,' ').split(/\s+/).filter(Boolean);
 if(words.length>35||words.some(w=>!allowed.has(w)))return null;
 if(!words.some(w=>/^(clinic|doctor|dr|appointment|appointments|booking|book|consultation|fee|fees|hours|contact|location|address|کلینک|ڈاکٹر|فیس|اپائنٹمنٹ|क्लिनिक|डॉक्टर|फीस|अपॉइंटमेंट)$/u.test(w)))return null;
 return words.join(' ');
}
