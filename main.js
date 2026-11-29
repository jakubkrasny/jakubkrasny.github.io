/* Pojistka pro starou verzi webu (do 29. 11. 2026 byla na kořeni).
   Nový web tento soubor nenačítá (používá js/main.js). Když ho načte stará
   stránka z mezipaměti Safari, jednou ji obnoví, aby se stáhla nová verze. */
(function(){
  try{
    var p=location.pathname;
    if(p!=='/'&&p!=='/index.html')return;
    if(document.querySelector('link[href*="css/style.css"]'))return;
    var k='jk-stara-verze-obnoveno';
    if(sessionStorage.getItem(k))return;
    sessionStorage.setItem(k,'1');
    location.reload();
  }catch(e){}
})();
