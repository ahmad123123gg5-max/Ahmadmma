
import { Component, signal, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AIService, LabScenario } from '../../services/ai.service';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-lab-page',
  imports: [CommonModule],
  template: `
    <div class="max-w-6xl mx-auto space-y-10 animate-in fade-in duration-700 pb-20">
      
      <!-- Hero Header -->
      <div class="bg-slate-950 p-12 md:p-16 rounded-[4rem] text-white shadow-3xl relative overflow-hidden border border-white/5">
        <div class="relative z-10 max-w-2xl text-right space-y-6">
          <div class="inline-flex items-center gap-3 bg-emerald-500/10 text-emerald-400 px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.3em] border border-emerald-500/20">
             <i class="fa-solid fa-flask-vial"></i> المختبر الافتراضي الشامل
          </div>
          <h2 class="text-4xl md:text-5xl font-black leading-tight">تدريب عملي <span class="text-emerald-500">بلا حدود</span></h2>
          <p class="text-slate-400 text-lg font-bold">أدخل تخصصك وابدأ محاكاة واقعية لأي مهارة عملية في العالم.</p>
        </div>
        <i class="fa-solid fa-microscope absolute -left-10 -bottom-10 text-[20rem] opacity-5"></i>
      </div>

      <!-- Lab Configuration -->
      @if (!currentScenario()) {
        <div class="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div class="lg:col-span-3 bg-slate-900 p-10 md:p-16 rounded-[3.5rem] border border-white/10 shadow-2xl space-y-10 animate-in slide-in-from-bottom duration-500">
             <div class="flex justify-between items-center border-b border-white/5 pb-8">
                <div class="flex gap-2">
                   <button (click)="selectedLang.set('ar')" [class.bg-emerald-600]="selectedLang() === 'ar'" class="px-4 py-2 rounded-xl text-xs font-black border border-white/10 text-white transition">العربية</button>
                   <button (click)="selectedLang.set('en')" [class.bg-emerald-600]="selectedLang() === 'en'" class="px-4 py-2 rounded-xl text-xs font-black border border-white/10 text-white transition">English</button>
                </div>
                <div class="text-right space-y-2">
                   <h3 class="text-2xl font-black text-white">تجهيز المختبر</h3>
                   <p class="text-slate-500 font-bold">حدد التخصص والموضوع لإنشاء بيئة تدريب مخصصة.</p>
                </div>
             </div>

             <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div class="space-y-4 text-right">
                   <label class="text-xs font-black text-slate-400 uppercase tracking-widest">التخصص / المجال</label>
                   <input #discipline type="text" placeholder="مثال: هندسة السيارات، القانون، الإلكترونيات..." 
                          class="w-full bg-slate-950 border border-white/10 p-6 rounded-2xl outline-none focus:ring-2 ring-emerald-500 transition text-white font-bold">
                </div>
                <div class="space-y-4 text-right">
                   <label class="text-xs font-black text-slate-400 uppercase tracking-widest">الموضوع العملي</label>
                   <input #subject type="text" placeholder="مثال: صيانة الفرامل، إجراءات التحقيق، لحام الدوائر..." 
                          class="w-full bg-slate-950 border border-white/10 p-6 rounded-2xl outline-none focus:ring-2 ring-emerald-500 transition text-white font-bold">
                </div>
             </div>

             <!-- File Upload -->
             <div class="space-y-4 text-right">
                <label class="text-xs font-black text-slate-400 uppercase tracking-widest">رفع ملف مرجعي (اختياري)</label>
                <div class="relative group cursor-pointer" (click)="fileInput.click()">
                   <input #fileInput type="file" class="hidden" (change)="onFileSelected($event)" multiple>
                   <div class="w-full bg-slate-950 border-2 border-dashed border-white/10 p-8 rounded-3xl flex flex-col items-center justify-center gap-4 group-hover:border-emerald-500/50 transition relative overflow-hidden">
                      @if (selectedFiles().length > 0) {
                      <i class="fa-solid fa-bolt-lightning text-3xl text-emerald-500"></i>
                    }
                      @if (selectedFiles().length === 0) {
                   <i class="fa-solid fa-cloud-arrow-up text-3xl text-slate-600 group-hover:text-emerald-500 transition"></i>
                 }
                      <p class="text-slate-500 font-bold">
                         @if (selectedFiles().length > 0) {
                           <span class="text-emerald-400 font-black">تم الرفع الفوري لـ {{ selectedFiles().length }} ملفات</span>
                         } @else {
                           اسحب الملفات هنا أو انقر للرفع السريع (صوت، PDF، صور)
                         }
                      </p>
                   </div>
                </div>
             </div>

             <button (click)="createLab(discipline.value, subject.value)" 
                     [disabled]="isBusy()"
                     class="w-full bg-emerald-600 text-white py-6 rounded-2xl font-black text-xl hover:scale-[1.02] transition shadow-2xl shadow-emerald-500/20 disabled:opacity-50 flex items-center justify-center gap-4">
                @if (isBusy()) {
                  <i class="fa-solid fa-spinner animate-spin"></i> جاري تجهيز المختبر...
                } @else {
                  <i class="fa-solid fa-bolt"></i> إنشاء المحاكاة الآن
                }
             </button>
          </div>

          <!-- History Box -->
          <div class="lg:col-span-1 bg-slate-900/50 p-8 rounded-[3rem] border border-white/5 space-y-6">
             <h4 class="text-white font-black text-right border-b border-white/5 pb-4">سجل المختبرات</h4>
             <div class="space-y-3">
                @for (h of labHistory(); track h.timestamp) {
                  <button (click)="loadFromHistory(h)" class="w-full text-right p-4 rounded-2xl bg-slate-950/50 border border-white/5 hover:border-emerald-500/30 transition group">
                     <p class="text-white font-bold text-sm group-hover:text-emerald-400 transition">{{ h.title }}</p>
                     <p class="text-[10px] text-slate-500">{{ h.discipline }} - {{ h.timestamp | date:'short' }}</p>
                  </button>
                } @empty {
                  <p class="text-slate-600 text-center py-10 text-sm font-bold italic">لا يوجد سجل حالياً</p>
                }
             </div>
          </div>
        </div>
      }

      <!-- Simulation Interface -->
      @if (currentScenario()) {
        <div class="flex justify-start mb-6">
           <button (click)="currentScenario.set(null)" class="flex items-center gap-2 text-slate-400 hover:text-white transition font-black">
              <i class="fa-solid fa-arrow-right"></i> العودة للرئيسية
           </button>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-10 animate-in zoom-in duration-500">
           
           <!-- Left Column: Scene & Steps -->
           <div class="lg:col-span-2 space-y-8">
              <!-- Scene Visual -->
              <div class="relative aspect-video rounded-[3.5rem] overflow-hidden border border-white/10 shadow-2xl bg-slate-950 group">
                 @if (labImage()) {
                   <img [src]="labImage()" 
                        class="w-full h-full object-cover opacity-60 animate-pan-slow transition-all duration-1000"
                        [style.animation-play-state]="isFailed() ? 'paused' : 'running'">
                 } @else {
                   <div class="w-full h-full flex items-center justify-center text-slate-800">
                      <i class="fa-solid fa-image text-8xl"></i>
                   </div>
                 }
                 <div class="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent z-20"></div>
                 <div class="absolute bottom-8 right-8 left-8 text-right z-30">
                    <h3 class="text-3xl font-black text-white mb-2">{{ currentScenario()?.title }}</h3>
                    <p class="text-slate-300 font-bold">{{ currentScenario()?.description }}</p>
                 </div>
              </div>

              <!-- Current Step -->
              <div class="bg-slate-900 p-10 rounded-[3.5rem] border border-white/10 shadow-2xl space-y-8 relative overflow-hidden">
                 @if (isFailed()) {
                   <div class="absolute inset-0 bg-rose-600/90 backdrop-blur-md flex flex-col items-center justify-center text-center p-10 z-20 animate-in fade-in duration-300">
                      <i class="fa-solid fa-triangle-exclamation text-7xl text-white mb-6 animate-bounce"></i>
                      <h4 class="text-3xl font-black text-white mb-4">خطأ فادح!</h4>
                      <p class="text-white text-xl font-bold mb-10">{{ currentScenario()?.steps?.[currentStep()]?.failureConsequence }}</p>
                      <button (click)="isFailed.set(false)" class="bg-white text-rose-600 px-12 py-4 rounded-2xl font-black text-lg hover:scale-105 transition shadow-xl">حاول مرة أخرى</button>
                   </div>
                 }

                 @if (isComplete()) {
                   <div class="absolute inset-0 bg-emerald-600/90 backdrop-blur-md flex flex-col items-center justify-center text-center p-10 z-20 animate-in fade-in duration-300">
                      <i class="fa-solid fa-trophy text-7xl text-white mb-6 animate-bounce"></i>
                      <h4 class="text-3xl font-black text-white mb-4">تم الإنجاز بنجاح!</h4>
                      <p class="text-white text-xl font-bold mb-10">لقد أتممت التدريب العملي بكفاءة عالية واكتسبت مهارات جديدة.</p>
                      <button (click)="currentScenario.set(null)" class="bg-white text-emerald-600 px-12 py-4 rounded-2xl font-black text-lg hover:scale-105 transition shadow-xl">العودة للرئيسية</button>
                   </div>
                 }

                 <div class="flex items-center justify-between border-b border-white/5 pb-6">
                    <span class="bg-emerald-500/10 text-emerald-400 px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">الخطوة {{ currentStep() + 1 }} من {{ currentScenario()?.steps?.length }}</span>
                    <h4 class="text-xl font-black text-white">الإجراء المطلوب</h4>
                 </div>

                 <p class="text-2xl text-slate-200 font-bold leading-relaxed text-right">
                    {{ currentScenario()?.steps?.[currentStep()]?.instruction }}
                 </p>

                 <div class="grid grid-cols-1 gap-4 pt-6">
                    @for (opt of randomizedOptions(); track opt.text; let i = $index) {
                      <button (click)="handleStep(opt.originalIndex)" 
                              class="w-full text-right p-6 rounded-2xl border-2 border-slate-800 hover:border-emerald-500 hover:bg-emerald-500/5 transition-all group font-bold flex justify-between items-center">
                         <span class="text-white text-lg">{{ opt.text }}</span>
                         <span class="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-xs group-hover:bg-emerald-500 group-hover:text-white transition">{{ i + 1 }}</span>
                      </button>
                    }
                 </div>
              </div>
           </div>

           <!-- Right Column: Tools & Inventory -->
           <div class="space-y-8">
              <div class="bg-slate-900 p-8 rounded-[3rem] border border-white/10 shadow-2xl space-y-8">
                 <h4 class="text-lg font-black text-white text-right border-b border-white/5 pb-4">الأدوات والمعدات</h4>
                 <div class="grid grid-cols-2 gap-4">
                    @for (item of currentScenario()?.items; track item.name) {
                      <div class="p-6 rounded-3xl bg-slate-950 border border-white/5 flex flex-col items-center justify-center text-center group hover:border-emerald-500/30 transition">
                         <div class="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 text-xl mb-4 group-hover:scale-110 transition">
                            <i [class]="item.icon"></i>
                         </div>
                         <p class="text-[10px] font-black text-white uppercase tracking-tighter">{{ item.name }}</p>
                      </div>
                    }
                 </div>
              </div>

              <div class="bg-emerald-600 p-8 rounded-[3rem] text-white shadow-2xl space-y-4 relative overflow-hidden">
                 <div class="relative z-10">
                    <h4 class="text-lg font-black mb-2">نصيحة الخبير 💡</h4>
                    <p class="text-sm font-bold opacity-90 leading-relaxed">تذكر دائماً اتباع إجراءات السلامة المهنية قبل البدء في أي خطوة عملية.</p>
                 </div>
                 <i class="fa-solid fa-lightbulb absolute -left-4 -bottom-4 text-8xl opacity-10"></i>
              </div>
           </div>
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .shadow-3xl { box-shadow: 0 40px 100px -20px rgba(0,0,0,0.5); }
    @keyframes pan {
      0% { transform: scale(1.1) translateX(-5%); }
      50% { transform: scale(1.2) translateX(5%); }
      100% { transform: scale(1.1) translateX(-5%); }
    }
    .animate-pan-slow {
      animation: pan 10s ease-in-out infinite;
    }
  `]
})
export class LabPage {
  private ai = inject(AIService);
  private ns = inject(NotificationService);
  
  isBusy = signal(false);
  currentScenario = signal<LabScenario | null>(null);
  labImage = signal<string>('');
  currentStep = signal(0);
  isFailed = signal(false);
  isComplete = signal(false);
  selectedLang = signal<'ar' | 'en'>('ar');
  selectedFiles = signal<{data: string, mimeType: string}[]>([]);
  
  labHistory = signal<unknown[]>(JSON.parse(localStorage.getItem('lab_history') || '[]'));
  randomizedOptions = signal<{text: string, originalIndex: number}[]>([]);

  constructor() {
    effect(() => {
      localStorage.setItem('lab_history', JSON.stringify(this.labHistory()));
    });
  }

  async createLab(discipline: string, subject: string) {
    if (!discipline || !subject) {
      alert('يرجى إدخال التخصص والموضوع أولاً.');
      return;
    }

    this.isBusy.set(true);
    
    try {
      const scenario = await this.ai.generatePracticalLab(discipline, subject, this.selectedLang(), this.selectedFiles());
      
      this.currentScenario.set(scenario);
      this.currentStep.set(0);
      this.isFailed.set(false);
      this.isComplete.set(false);
      this.selectedFiles.set([]); // Reset files
      
      this.shuffleOptions();

      // Save to history
      const historyItem = {
        title: scenario.title,
        discipline,
        subject,
        scenario,
        timestamp: new Date().toISOString()
      };
      this.labHistory.update(h => [historyItem, ...h.slice(0, 9)]);

      // Trigger notification
      this.ns.show(
        this.selectedLang() === 'ar' ? 'المختبر جاهز' : 'Lab Ready',
        this.selectedLang() === 'ar' ? `تم تجهيز محاكاة ${scenario.title}` : `Simulation for ${scenario.title} is ready`,
        'success',
        'fa-flask-vial'
      );

      // Generate visual in background
      this.ai.generateLabImage(scenario.imagePrompt).then(img => this.labImage.set(img));
      
    } catch (e) {
      console.error(e);
      alert('حدث خطأ أثناء إعداد المختبر. حاول مرة أخرى.');
    } finally {
      this.isBusy.set(false);
    }
  }

  async onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const files = input.files;
    if (!files || files.length === 0) return;

    const filePromises = Array.from(files as FileList).map(file => {
      return new Promise<{data: string, mimeType: string}>((resolve) => {
        const reader = new FileReader();
        reader.onload = (e: ProgressEvent<FileReader>) => {
          const base64 = (e.target?.result as string).split(',')[1];
          resolve({ data: base64, mimeType: file.type });
        };
        reader.readAsDataURL(file);
      });
    });

    const results = await Promise.all(filePromises);
    this.selectedFiles.update(current => [...current, ...results]);
    
    // Reset input
    input.value = '';
  }

  loadFromHistory(item: { scenario: LabScenario, title: string, discipline: string, subject: string, timestamp: string }) {
    this.currentScenario.set(item.scenario);
    this.currentStep.set(0);
    this.isFailed.set(false);
    this.isComplete.set(false);
    this.shuffleOptions();
    this.ai.generateLabImage(item.scenario.imagePrompt).then(img => this.labImage.set(img));
  }

  shuffleOptions() {
    const scenario = this.currentScenario();
    if (!scenario) return;
    
    const step = scenario.steps[this.currentStep()];
    const options = step.options.map((text, i) => ({ text, originalIndex: i }));
    
    // Fisher-Yates shuffle
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }
    
    this.randomizedOptions.set(options);
  }

  handleStep(choice: number) {
    const scenario = this.currentScenario();
    if (!scenario) return;

    const step = scenario.steps[this.currentStep()];
    if (choice === step.correctOption) {
      this.playSound('https://cdn.pixabay.com/audio/2022/03/10/audio_c8c8a73456.mp3');
      if (this.currentStep() < scenario.steps.length - 1) {
        this.currentStep.update(s => s + 1);
        this.shuffleOptions();
      } else {
        this.isComplete.set(true);
        this.ai.simulationsCompleted.update(c => c + 1);
        this.ai.addPerformanceRecord({
          date: new Date().toISOString(),
          score: 100,
          type: 'simulation'
        });
      }
    } else {
      this.playSound('https://cdn.pixabay.com/audio/2022/03/10/audio_783ed375da.mp3');
      this.isFailed.set(true);
    }
  }

  private playSound(url: string) {
    const audio = new Audio(url);
    audio.play().catch(e => console.error('Sound play failed', e));
  }

  resetLab() {
    this.currentStep.set(0);
    this.isFailed.set(false);
    this.isComplete.set(false);
    if (this.isComplete()) {
      this.currentScenario.set(null);
      this.labImage.set('');
    }
  }
}
