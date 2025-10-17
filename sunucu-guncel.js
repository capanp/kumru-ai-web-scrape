const express = require('express');
const app = express();
app.use(express.json());

let queueEdge = []; // QUEUE 1: MS Edge için ({ yazi, link })
let queueChrome = []; // QUEUE 2: Chrome için ({ cevap, link })

app.get('/pending-edge', (req, res) => {
  res.json({ yazi: queueEdge.length > 0 ? queueEdge[0].yazi : null });
});

app.get('/pending-chrome', (req, res) => {
  const item = queueChrome.length > 0 ? queueChrome[0] : null;
  res.json({ yazi: item ? item.cevap : null, link: item ? item.link : null });
});

app.post('/process', (req, res) => {
  const { yazi, link } = req.body;
  if (!yazi || !link) {
    return res.status(400).json({ status: 'error', message: 'yazi ve link zorunlu!' });
  }
  queueEdge.push({ yazi, link });
  console.log('📥 İSTEK EDGE KUYRUĞUNA EKLENDİ:', yazi, 'Link:', link, '| Edge Kuyruk:', queueEdge);
  res.json({ status: 'success', sonuc: `✅ ${yazi} Edge kuyruğuna alındı... Link: ${link}` });
});

app.post('/result-edge', (req, res) => {
  const { orijinal, cevap } = req.body;
  console.log('📤 EDGE UZANTIDAN CEVAP GELDİ!');
  console.log('🎯 ORİJİNAL:', orijinal || '❌ NULL!');
  console.log('✅ BOT CEVAP (250 char):', cevap);
  console.log('================================');
  
  let foundLink = null;
  if (queueEdge.length > 0) {
    if (orijinal && queueEdge[0].yazi === orijinal) {
      foundLink = queueEdge[0].link;
      queueEdge.shift();
      console.log('🧹 EDGE NORMAL SİLME! Kalan:', queueEdge.length);
    } else {
      console.log('🚨 NULL GELDİ! EDGE FORÇE SİLME!');
      foundLink = queueEdge[0].link;
      queueEdge.shift();
      console.log('🧹 EDGE FORÇE SİLME! Kalan:', queueEdge.length);
    }
  } else {
    console.log('⚠️ EDGE KUYRUĞU BOŞ!');
  }
  
  if (cevap && foundLink) {
    queueChrome.push({ cevap, link: foundLink });
    console.log('📥 CEVAP CHROME KUYRUĞUNA EKLENDİ:', cevap, 'Link:', foundLink, '| Chrome Kuyruk:', queueChrome);
  } else {
    console.error('🚨 Cevap veya link eksik, Chrome\'a eklenmedi!');
  }
  
  res.json({ status: 'received', message: 'Cevap kaydedildi ve Chrome\'a yönlendirildi!' });
});

app.post('/result-chrome', (req, res) => {
  const { orijinal, sonuc } = req.body;
  console.log('📤 CHROME UZANTIDAN SONUÇ GELDİ!');
  console.log('🎯 ORİJİNAL:', orijinal || '❌ NULL!');
  console.log('✅ EYLEM SONUCU:', sonuc || 'Tamamlandı!');
  console.log('================================');
  
  if (queueChrome.length > 0) {
    if (orijinal && queueChrome[0].cevap === orijinal) {
      queueChrome.shift();
      console.log('🧹 CHROME NORMAL SİLME! Kalan:', queueChrome.length);
    } else {
      console.log('🚨 NULL GELDİ! CHROME FORÇE SİLME!');
      queueChrome.shift();
      console.log('🧹 CHROME FORÇE SİLME! Kalan:', queueChrome.length);
    }
  } else {
    console.log('⚠️ CHROME KUYRUĞU BOŞ!');
  }
  
  res.json({ status: 'received', message: 'Eylem tamamlandı!' });
});

app.listen(8080, () => {
  console.log('🌐 KUMRU.AI ÇİFT UZANTI SUNUCU HAZIR!');
  console.log('📥 POST /process → Edge kuyruğuna ekle (yazi + link zorunlu)');
  console.log('📤 POST /result-edge ← Edge\'den cevap al & Chrome\'a (cevap + link) ekle');
  console.log('📤 POST /result-chrome ← Chrome\'dan sonuç al & sil');
});