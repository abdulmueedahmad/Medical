// Fixed Gregorian national observances, not clinic closure dates.
// No guessing, user information or external calendar request is required.
import {pakistanDate} from './clinic-islamic-greeting.mjs';
export const NATIONAL_DISMISS_PREFIX='clinic-national-greeting-dismissed-v1:';
export const NATIONAL_OCCASIONS=Object.freeze([
 {id:'kashmir-solidarity',date:'02-05',title:'Kashmir Solidarity Day',message:'We express our solidarity with the people of Kashmir and wish them peace, dignity and well-being.',urdu:'یومِ یکجہتی کشمیر پر کشمیری عوام کے لیے امن، سلامتی اور خوشحالی کی دعا۔'},
 {id:'pakistan-day',date:'03-23',title:'Pakistan Day Mubarak',message:'Celebrating the spirit of unity, faith and discipline. May Pakistan always prosper in peace and good health.',urdu:'یومِ پاکستان مبارک! اللہ پاکستان کو امن، ترقی اور خوشحالی عطا فرمائے۔'},
 {id:'labour-day',date:'05-01',title:'Labour Day',message:'Honouring the dedication, dignity and hard work of every worker. Wishing all workers health, safety and well-being.',urdu:'یومِ مزدور پر تمام محنت کشوں کی خدمت اور محنت کو سلام۔'},
 {id:'youm-e-takbeer',date:'05-28',title:'Youm-e-Takbeer',message:'May Pakistan remain united and prosperous, with a peaceful and secure future for every citizen.',urdu:'یومِ تکبیر پر پاکستان کے امن، اتحاد، سلامتی اور خوشحالی کی دعا۔'},
 {id:'minorities-day',date:'08-11',title:'National Minorities Day',message:'Celebrating the dignity, inclusion and contributions of every community in Pakistan. May all Pakistanis live in peace and harmony.',urdu:'قومی یومِ اقلیت پر تمام پاکستانیوں کے لیے مساوات، احترام، امن اور بھائی چارے کی دعا۔'},
 {id:'independence-day',date:'08-14',title:'Happy Independence Day, Pakistan!',message:'Dr. Sharif ENT Clinic wishes every Pakistani a joyful Independence Day. May our homeland flourish in peace, unity and good health. Pakistan Zindabad!',urdu:'جشنِ آزادی مبارک! اللہ ہمارے وطن کو امن، ترقی اور خوشحالی عطا فرمائے۔ پاکستان زندہ باد!'},
 {id:'defence-day',date:'09-06',title:'Defence and Martyrs Day',message:'We honour the courage, service and sacrifices of those who defended Pakistan, and pray for lasting peace.',urdu:'یومِ دفاع و شہداء پر وطن کے محافظوں اور شہداء کی قربانیوں کو سلام۔'},
 {id:'quaid-remembrance',date:'09-11',title:'Remembering Quaid-e-Azam',message:'Paying respectful tribute to Muhammad Ali Jinnah, the founder of Pakistan. May we uphold his ideals of unity, faith and discipline.',urdu:'قائداعظم محمد علی جناح کی برسی پر ان کی قیادت اور خدمات کو خراجِ عقیدت۔'},
 {id:'kashmir-black-day',date:'10-27',title:'Kashmir Black Day',message:'A day of remembrance and solidarity. We pray for the safety, dignity and peace of all affected communities.',urdu:'یومِ سیاہ کشمیر پر امن، انسانی وقار اور سلامتی کی دعا۔'},
 {id:'iqbal-day',date:'11-09',title:'Iqbal Day',message:'Honouring Allama Muhammad Iqbal, Poet of the East. May his vision inspire knowledge, courage and service to humanity.',urdu:'یومِ اقبال پر شاعرِ مشرق علامہ محمد اقبال کو خراجِ عقیدت۔ ان کی فکر ہمیں علم، خودی اور خدمت کا راستہ دکھائے۔'},
 {id:'quaid-day',date:'12-25',title:'Quaid-e-Azam Day',message:'Remembering the birth of Muhammad Ali Jinnah. May his vision guide Pakistan towards unity, justice, peace and prosperity.',urdu:'یومِ قائداعظم پر بانیٔ پاکستان محمد علی جناح کو خراجِ تحسین۔ اللہ پاکستان کو امن اور خوشحالی عطا فرمائے۔'}
]);
export function nationalGreeting(at=new Date()){
 const today=pakistanDate(at);
 if(!today)return null;
 const year=today.slice(0,4),date=today.slice(5);
 const occasion=NATIONAL_OCCASIONS.find(item=>item.date===date);
 return occasion?{...occasion,year,key:occasion.id+'-'+year}:null;
}
export function visibleNationalGreeting(at,dismissedKeys=[]){
 const occasion=nationalGreeting(at);
 return occasion&&!dismissedKeys.includes(occasion.key)?occasion:null;
}
