# DrošaParole paroļu rīks senioriem
 
## Funkcionālās prasības
### Lietotājs
* **Var ģenerēt viegli iegaumējamu frāzes paroli latviešu vai angļu valodā, pēc izvēles norādot savu vārdu;**
* **Var ģenerēt nejaušu paroli ar izvēlētu garumu (8-32 zīmes) un rakstzīmju veidiem;**
* **Var uzlabot paša ievadītu tekstu, pievienojot ciparus un simbolus;**
* **Var pārbaudīt esošu paroli, to nemainot;**
* **Var redzēt paroles stiprumu, aptuveno uzlaušanas laiku un to, cik viegli paroli atcerēties;**
* **Var uzzināt, vai parole ir atrasta zināmās datu noplūdēs;**
* **Var nokopēt paroli un notīrīt ievades lauku;**
* **Var noklausīties paroli pa vienai zīmei ar funkciju „Nolasīt pa burtiem“, pats vai automātiski izvēlētā tempā;**
* **Var mainīt valodu (LV/EN), noformējumu (gaišs/tumšs) un teksta lielumu, un izvēle tiek saglabāta;**
* **Var ieslēgt eksperta režīmu ar entropiju un SHA-1 jaucējkodu.**
 
## Nefunkcionālās prasības
* **Parole netiek saglabāta un netiek nosūtīta uz serveri, noplūžu pārbaudei nosūta tikai 5 SHA-1 jaucējkoda zīmes (k-anonimitāte);**
* **Paroļu ģenerēšanai izmanto kriptogrāfiski drošu nejaušo skaitļu ģeneratoru crypto.getRandomValues();**
* **Rīks darbojas pārlūkprogrammā bez instalēšanas, reģistrācijas un maksas;**
* **Saskarne piemērota senioriem, ar lielu fontu, augstu kontrastu un vienkāršu valodu;**
* **Google Lighthouse pieejamības novērtējums ir 100 punkti;**
* **Lapa pielāgota gan datora, gan telefona ekrānam;**
* **Ja ārējais API nav pieejams, rīks turpina darboties un parāda saprotamu paziņojumu;**
* **Pirmkods publicēts ar MIT licenci.**

