import { createApp } from './app.js';

const port = Number(process.env.PORT || 3100);
const { app } = createApp();
const sunucu = app.listen(port, () => console.log(`Denge LMS http://localhost:${port} adresinde çalışıyor`));
// Node'un 5 dakikalık varsayılan sınırı, yavaş bağlantıdan büyük video yüklemeyi yarıda keser.
sunucu.requestTimeout = 2 * 60 * 60 * 1000;
