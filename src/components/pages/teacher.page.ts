
import { Component, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AIService } from '../../services/ai.service';

@Component({
  selector: 'app-teacher-page',
  imports: [CommonModule],
  template: `
    <div class="max-w-6xl mx-auto space-y-10 animate-in fade-in duration-700 pb-20">
      @if (ai.userRole() !== 'teacher' && ai.userRole() !== 'admin') {
        <div class="bg-slate-900 p-16 rounded-[4rem] border border-white/10 text-center shadow-2xl space-y-8">
           <div class="w-24 h-24 bg-rose-500/10 rounded-full flex items-center justify-center text-rose-500 text-4xl mx-auto border border-rose-500/20">
             <i class="fa-solid fa-lock"></i>
           </div>
           <div class="space-y-4">
             <h2 class="text-3xl font-black text-white">هذه المنطقة مغلقة</h2>
             <p class="text-slate-400 font-bold text-lg">لوحة المعلم متاحة فقط لأعضاء هيئة التدريس المعتمدين.</p>
           </div>
           <button (click)="goHome()" class="bg-white text-slate-950 px-10 py-4 rounded-2xl font-black hover:scale-105 transition shadow-2xl">العودة للرئيسية</button>
        </div>
      } @else {
        <div class="flex flex-col md:flex-row justify-between items-center gap-6">
           <h2 class="text-4xl font-black text-white">{{ uiLabels().title }} 👨‍🏫</h2>
           <div class="flex gap-4">
              <button class="bg-indigo-600 text-white px-8 py-4 rounded-2xl font-black shadow-xl hover:scale-105 transition">
                 <i class="fa-solid fa-plus mr-2"></i> {{ uiLabels().newQuiz }}
              </button>
           </div>
        </div>

        <!-- Academic Dashboard -->
        <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
           @for (stat of stats(); track stat.label) {
              <div class="bg-slate-900 p-8 rounded-[3rem] border border-white/5 relative overflow-hidden group">
                 <p class="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">{{ stat.label }}</p>
                 <p class="text-3xl font-black text-white" [class.text-emerald-400]="stat.color === 'emerald'">{{ stat.value }}</p>
              </div>
           }
        </div>

        <!-- General Academic Progress (Non-Personal) -->
        <div class="bg-slate-900 p-10 rounded-[4rem] border border-white/10 text-right shadow-2xl space-y-10">
           <div class="flex justify-between items-center border-b border-white/5 pb-8">
              <h3 class="text-2xl font-black text-white">{{ uiLabels().recordsTitle }}</h3>
              <span class="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Global Academic Monitoring</span>
           </div>

           <div class="py-20 text-center opacity-30">
              <p class="text-xl font-bold">تم إخفاء سجلات الأهداف الشخصية بناءً على سياسة الخصوصية الجديدة.</p>
              <p class="text-sm mt-2">يتم عرض الإحصائيات الأكاديمية التجميعية فقط.</p>
           </div>
        </div>
      }
    </div>
  `,
  styles: [`:host { display: block; }`]
})
export class TeacherPage {
  ai = inject(AIService);

  goHome() {
    // This is a hacky way to access parent component, but works for this demo
    ((window as unknown as Record<string, unknown>)['appComponent'] as { activePage: { set: (page: string) => void } })?.activePage.set('overview');
  }

  stats = signal([
    { label: 'إجمالي الطلاب', value: '142', icon: 'fa-solid fa-users', color: 'white' },
    { label: 'معدل النجاح العام', value: '89%', icon: 'fa-solid fa-graduation-cap', color: 'emerald' },
    { label: 'الاختبارات المنجزة', value: '4.2k', icon: 'fa-solid fa-check-double', color: 'white' },
    { label: 'تفاعل المنصة', value: '92%', icon: 'fa-solid fa-bolt', color: 'white' }
  ]);

  uiLabels = computed(() => {
    const isAr = this.ai.currentLanguage() === 'ar';
    return isAr ? {
      title: 'بوابة الإشراف الأكاديمي',
      newQuiz: 'إنشاء اختبار موحد',
      recordsTitle: 'تحليلات الأداء الأكاديمي العام'
    } : {
      title: 'Academic Supervision Portal',
      newQuiz: 'Create Institutional Quiz',
      recordsTitle: 'Global Academic Performance Analytics'
    };
  });
}
