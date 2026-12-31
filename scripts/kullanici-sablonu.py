# web/public/sablon/denge-akademi-kullanici-listesi.xlsx dosyasını üretir (openpyxl gerekir).
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
import os
W = Workbook(); s = W.active; s.title = 'Kişiler'
B = [('Ad soyad', 30), ('Kullanıcı adı', 24), ('Şifre', 20), ('Departman', 30), ('Yetki', 14)]
ince = Side(style='thin', color='D5DCE6')
for i, (ad, en) in enumerate(B, 1):
    h = s.cell(1, i, ad); h.font = Font(name='Arial', bold=True, color='FFFFFF', size=11); h.fill = PatternFill('solid', fgColor='17365D'); h.alignment = Alignment(vertical='center')
    s.column_dimensions[h.column_letter].width = en
s.row_dimensions[1].height = 26; s.freeze_panes = 'A2'
for r in range(2, 502):
    for k in range(1, 6):
        h = s.cell(r, k); h.number_format = '@'; h.font = Font(name='Arial', size=11); h.border = Border(bottom=ince)
        if k in (1, 4): h.fill = PatternFill('solid', fgColor='FFF9E5')
d = DataValidation(type='list', formula1='"Personel,Yönetici"', allow_blank=True, showErrorMessage=True, errorTitle='Yetki', error='Personel ya da Yönetici seçin.'); s.add_data_validation(d); d.add('E2:E501')
d = DataValidation(type='list', formula1="Departmanlar!$A$2:$A$101", allow_blank=True, showErrorMessage=False); s.add_data_validation(d); d.add('D2:D501')
D = W.create_sheet('Departmanlar'); D['A1'] = 'Departman'; D['A1'].font = Font(name='Arial', bold=True, color='FFFFFF'); D['A1'].fill = PatternFill('solid', fgColor='17365D'); D.column_dimensions['A'].width = 36; D.column_dimensions['C'].width = 70
D['C1'] = 'Departman adlarını alt alta yazın; Kişiler sayfasında açılır listeden seçilir.'; D['C1'].font = Font(name='Arial', italic=True, color='555555')
N = W.create_sheet('Nasıl doldurulur'); N.column_dimensions['A'].width = 20; N.column_dimensions['B'].width = 95
for a, b in [('Sütun', 'Ne yazılır?'), ('Ad soyad', 'Zorunlu. Örnek: Ayşe Yılmaz'), ('Kullanıcı adı', 'Boş bırakılabilir; addan üretilir (ayse.yilmaz). Elle yazarken ç, ğ, ı, ö, ş, ü ve boşluk kullanmayın.'), ('Şifre', 'Boş bırakılabilir; sistem herkese ayrı şifre üretir ve ekleme bitince listesini indirirsiniz. Elle yazılırsa en az 8 karakter olmalı.'), ('Departman', 'Eğitimler departmana göre atanır. Önce Departmanlar sayfasına yazın, sonra listeden seçin. Sitede olmayan departman kendiliğinden açılır.'), ('Yetki', 'Boş bırakılırsa Personel olur. Yönetici, bütün kişileri ve eğitimleri düzenleyebilir; yalnız gereken kişilere verin.'), ('Yükleme', 'Sitede soldaki menüden Personel > Excel’den ekle. Önce liste gösterilir, siz onaylayınca kişiler eklenir.'), ('Yeniden yükleme', 'Aynı dosyaya yeni kişi ekleyip tekrar yükleyebilirsiniz; kayıtlı kişiler değişmez.')]:
    N.append([a, b])
for r in N.iter_rows():
    for h in r: h.font = Font(name='Arial', size=11, bold=h.row == 1 or h.column == 1); h.alignment = Alignment(wrap_text=True, vertical='top')
W.save(os.path.join(os.path.dirname(__file__), '../web/public/sablon/denge-akademi-kullanici-listesi.xlsx'))
