// ORT-05: müşteri ziyareti
VIDEO({ oda: 'lobi', ozel: {
  2: (t, s) => TURLER.ekran(t, s, (x, w, h, q, z) => eZaman(x, w, h, q, z, [['Yola çıkarken', 'Varış saatini bildir'], ['Kapıda', 'Kendini ve işi tanıt'], ['Plan değişince', 'Beklemeden haber ver', RK.f1], ['Bitirirken', 'Göster, açık konuyu söyle'], ['Aynı gün', 'Yazılı özet gönder']], 'Her temasta müşteri bir sonraki adımı öğrenir'), { can: 1 }),
} });
