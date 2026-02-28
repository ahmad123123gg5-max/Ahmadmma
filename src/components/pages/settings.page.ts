
import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-settings-page',
  imports: [CommonModule],
  template: `
    <div class="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-700">
      <div class="flex justify-between items-center">
        <h2 class="text-3xl font-black text-white">الإعدادات ⚙️</h2>
        @if (saved()) {
          <span class="bg-emerald-500/10 text-emerald-400 px-4 py-2 rounded-xl text-xs font-black animate-in slide-in-from-right">تم حفظ التغييرات بنجاح!</span>
        }
      </div>
      
      <div class="glass p-10 rounded-[3rem] border border-white/5 space-y-10 shadow-xl">
         <section class="text-right">
            <h4 class="font-black text-indigo-500 uppercase tracking-widest text-xs mb-8">إعدادات الملف الشخصي</h4>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
               <div class="space-y-3">
                  <label class="text-xs font-black text-slate-400 px-2 uppercase tracking-widest">الاسم الكامل</label>
                  <input type="text" value="أحمد العتيبي" class="w-full bg-slate-950 text-white p-5 rounded-2xl border border-white/10 focus:ring-2 ring-indigo-500 outline-none transition">
               </div>
               <div class="space-y-3">
                  <label class="text-xs font-black text-slate-400 px-2 uppercase tracking-widest">البريد الإلكتروني</label>
                  <input type="email" value="ahmed@example.com" class="w-full bg-slate-950 text-white p-5 rounded-2xl border border-white/10 focus:ring-2 ring-indigo-500 outline-none transition">
               </div>
            </div>
         </section>

         <section class="pt-10 border-t border-white/5 text-right">
            <h4 class="font-black text-indigo-500 uppercase tracking-widest text-xs mb-8">التفضيلات والأمان</h4>
            <div class="flex flex-wrap gap-4">
               <button (click)="save()" [disabled]="isSaving()" 
                       class="bg-indigo-600 text-white px-10 py-4 rounded-2xl font-black shadow-xl shadow-indigo-500/20 hover:scale-105 transition disabled:opacity-50">
                  {{ isSaving() ? 'جاري الحفظ...' : 'حفظ كافة التغييرات' }}
               </button>
               <button (click)="changePassword()" class="bg-slate-800 text-white px-8 py-4 rounded-2xl font-black border border-white/10 hover:bg-slate-700 transition">تغيير كلمة المرور</button>
            </div>
         </section>
      </div>
    </div>
  `
})
export class SettingsPage {
  isSaving = signal(false);
  saved = signal(false);

  save() {
    this.isSaving.set(true);
    setTimeout(() => {
      this.isSaving.set(false);
      this.saved.set(true);
      setTimeout(() => this.saved.set(false), 3000);
    }, 1200);
  }

  changePassword() {
    alert('سيتم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.');
  }
}
