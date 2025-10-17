let pendingYazi = null;
let isProcessing = false;

setInterval(async () => {
  if (isProcessing) return;
  
  try {
    const response = await fetch('http://localhost:8080/pending-edge');
    const data = await response.json();
    
    if (data.yazi && data.yazi !== pendingYazi) {
      pendingYazi = data.yazi;
      isProcessing = true;
      console.log('🚀 UZANTI: Kumru.ai isteği yakalandı!', pendingYazi);
      
      const newTab = await chrome.tabs.create({ url: 'https://kumru.ai/' });
      console.log('✅ KUMRU.AI SEKME AÇILDI! Tab ID:', newTab.id);
      
      chrome.tabs.onUpdated.addListener(function listener(tabId, info) {
        if (tabId === newTab.id && info.status === 'complete') {
          chrome.tabs.onUpdated.removeListener(listener);
          console.log('📄 KUMRU.AI YÜKLENDİ!');
          
          setTimeout(async () => {
            console.log('🔍 MESSAJ GÖNDERME BAŞLIYOR...');
            
            await chrome.scripting.executeScript({
              target: { tabId: newTab.id },
              func: (yazi) => {
                console.log('🔥 KUMRU KONSOL: SCRIPT BAŞLADI!', yazi);
                
                const textarea = document.querySelector('textarea[placeholder*="Mesajınızı"]');
                if (textarea) {
                  textarea.value = yazi;
                  textarea.focus();
                  textarea.dispatchEvent(new Event('input', { bubbles: true }));
                  console.log('✅ TEXTAREA DOLDU!', yazi);
                  
                  setTimeout(() => {
                    let maviButton = document.querySelector('button.absolute.bottom-4.right-4') ||
                                   document.querySelector('button.bg-blue-500') ||
                                   document.querySelector('button:has(> svg)') ||
                                   document.querySelector('button[style*="bottom"]') ||
                                   document.querySelector('button:not([disabled])');
                    
                    if (maviButton && !maviButton.disabled) {
                      maviButton.click();
                      console.log('✅ MAVİ BUTON TIKLANDI! →');
                    }
                  }, 1500);
                }
              },
              args: [pendingYazi]
            });
            
            // ✅ AKILLI RESET: Cevap gelir gelmez!
            setTimeout(async () => {
              console.log('🔍 BOT CEVABI ARANIYOR...');
              const cevapResults = await chrome.scripting.executeScript({
                target: { tabId: newTab.id },
                func: () => {
                  const paragraphs = document.querySelectorAll('div.flex.items-start.space-x-2 p');
                  let fullText = '';
                  paragraphs.forEach(p => fullText += p.textContent.trim() + ' ');
                  return fullText.trim().substring(0, 250) || 'Cevap gecikiyor...';
                }
              });
              
              const botCevap = cevapResults[0]?.result;
              console.log('✅ BOT CEVAP ALINDI:', botCevap);
              
              // SUNUCUYA GÖNDER
              fetch('http://localhost:8080/result-edge', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                  status: 'success', 
                  orijinal: pendingYazi,
                  cevap: botCevap 
                })
              }).then(() => {
                console.log('📤 SUNUCUYA GÖNDERİLDİ!');
                
                // ✅ AKILLI RESET: CEVAP ALIR ALMAZ!
                isProcessing = false;
                pendingYazi = null;
                console.log('⚡ AKILLI RESET! SONRAKİ İSTEK HAZIR! ⏰', new Date().toLocaleTimeString());
              });
              
            }, 8000); // 8 sn'den sonra cevap ara (minimum)
            
          }, 6000);
        }
      });
      
      // ✅ GÜVENLİK: MAX 30 sn (eğer cevap çok gecikirse)
      setTimeout(() => {
        if (isProcessing) {
          isProcessing = false;
          pendingYazi = null;
          console.log('🛡️ MAX ZAMAN AŞIMI - HAZIR!');
        }
      }, 30000);
    }
  } catch(e) { }
}, 2000);

console.log('⚡ Kumru.ai AKILLI RESET Bot aktif!');