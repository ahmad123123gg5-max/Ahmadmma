
import { Component, signal, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AIService } from '../../services/ai.service';
import { Document, Packer, Paragraph, TextRun, AlignmentType, HeadingLevel } from 'docx';

interface SearchHistory {
  query: string;
  timestamp: string;
  level: string;
  language: string;
  result: { text: string, sources: { title: string, uri: string }[] };
}

@Component({
  selector: 'app-research-page',
  imports: [CommonModule],
  template: `
    <div class="max-w-6xl mx-auto space-y-10 animate-in fade-in duration-700 pb-20">
       <!-- Search Engine Header -->
       <div class="bg-slate-950 rounded-[4rem] p-12 md:p-20 text-center relative overflow-hidden shadow-2xl border border-white/5">
          <div class="relative z-10 space-y-10 max-w-4xl mx-auto">
             <div class="inline-flex items-center gap-3 bg-indigo-500/10 text-indigo-400 px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.3em] border border-indigo-500/20">
                <i class="fa-solid fa-microscope"></i> محرك البحث الأكاديمي المتقدم
             </div>
             
             <div class="space-y-4">
                <h2 class="text-4xl md:text-6xl font-black text-white tracking-tighter leading-tight">
                   ابحث في <span class="text-indigo-500">قواعد البيانات</span> العالمية بدقة متناهية
                </h2>
                <p class="text-slate-500 text-lg font-bold">استرجع المعلومات من المصادر الأصلية والموثوقة في أجزاء من الثانية.</p>
             </div>

             <!-- Search Controls -->
             <div class="space-y-6">
                <div class="relative group">
                   <input #searchQuery type="text" 
                          (keyup.enter)="search(searchQuery.value)"
                          placeholder="مثال: الذكاء الاصطناعي في الطب..." 
                          class="w-full bg-white/5 border border-white/10 p-6 md:p-8 rounded-[2.5rem] outline-none focus:ring-4 ring-indigo-500/20 focus:bg-white/10 transition-all text-white text-xl md:text-2xl text-center font-bold shadow-2xl">
                   <button (click)="search(searchQuery.value)" 
                           [disabled]="isBusy()"
                           class="absolute left-4 top-1/2 -translate-y-1/2 w-14 h-14 md:w-16 md:h-16 bg-indigo-600 text-white rounded-full flex items-center justify-center hover:scale-110 active:scale-95 transition shadow-xl disabled:opacity-50">
                      <i class="fa-solid fa-magnifying-glass text-xl" [class.fa-spinner]="isBusy()" [class.animate-spin]="isBusy()"></i>
                   </button>
                </div>

                <div class="flex flex-wrap justify-center gap-4">
                   <!-- Level Selection -->
                   <div class="flex bg-white/5 p-1.5 rounded-2xl border border-white/10">
                      @for (lvl of levels; track lvl.id) {
                        <button (click)="selectedLevel.set(lvl.id)" 
                                [class.bg-indigo-600]="selectedLevel() === lvl.id"
                                [class.text-white]="selectedLevel() === lvl.id"
                                class="px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all hover:bg-white/5">
                           {{ lvl.label }}
                        </button>
                      }
                   </div>

                   <!-- Language Selection -->
                   <div class="flex bg-white/5 p-1.5 rounded-2xl border border-white/10">
                      <button (click)="selectedLang.set('ar')" 
                              [class.bg-indigo-600]="selectedLang() === 'ar'"
                              [class.text-white]="selectedLang() === 'ar'"
                              class="px-6 py-2 rounded-xl text-[10px] font-black transition-all">العربية</button>
                      <button (click)="selectedLang.set('en')" 
                              [class.bg-indigo-600]="selectedLang() === 'en'"
                              [class.text-white]="selectedLang() === 'en'"
                              class="px-6 py-2 rounded-xl text-[10px] font-black transition-all">English</button>
                   </div>
                </div>
             </div>
          </div>
          
          <!-- Background Decoration -->
          <div class="absolute top-0 right-0 w-96 h-96 bg-indigo-600/5 rounded-full blur-[120px]"></div>
          <div class="absolute bottom-0 left-0 w-96 h-96 bg-emerald-600/5 rounded-full blur-[120px]"></div>
       </div>

       <!-- Main Content Area -->
       <div class="grid grid-cols-1 lg:grid-cols-4 gap-10">
          
          <!-- History Sidebar -->
          <div class="lg:col-span-1 space-y-6">
             <div class="flex items-center justify-between px-4">
                <h3 class="text-sm font-black text-white uppercase tracking-widest">سجل البحث</h3>
                <button (click)="clearHistory()" class="text-[10px] text-rose-500 font-bold hover:underline">مسح الكل</button>
             </div>
             
             <div class="space-y-3 max-h-[600px] overflow-y-auto no-scrollbar pr-2">
                @for (item of history(); track item.timestamp) {
                  <button (click)="loadFromHistory(item)" 
                          [class.border-indigo-500/50]="searchResult()?.text === item.result.text"
                          class="w-full text-right p-5 rounded-3xl glass border border-white/5 hover:border-white/20 transition group">
                     <p class="text-xs font-black text-white truncate mb-2">{{ item.query }}</p>
                     <div class="flex items-center justify-between text-[9px] font-bold text-slate-500">
                        <span>{{ item.timestamp | date:'shortTime' }}</span>
                        <span class="bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded-full">{{ item.level }}</span>
                     </div>
                  </button>
                } @empty {
                  <div class="text-center py-10 opacity-20">
                     <i class="fa-solid fa-history text-3xl mb-4 block"></i>
                     <p class="text-xs font-bold">لا يوجد سجلات بعد</p>
                  </div>
                }
             </div>
          </div>

          <!-- Results Section -->
          <div class="lg:col-span-3 space-y-8">
             @if (isBusy()) {
               <div class="py-20 text-center space-y-6 bg-slate-900/50 rounded-[4rem] border border-white/5">
                  <div class="flex justify-center gap-2">
                     <div class="w-3 h-12 bg-indigo-500 rounded-full animate-bounce" style="animation-delay: 0s"></div>
                     <div class="w-3 h-12 bg-indigo-500 rounded-full animate-bounce" style="animation-delay: 0.1s"></div>
                     <div class="w-3 h-12 bg-indigo-500 rounded-full animate-bounce" style="animation-delay: 0.2s"></div>
                  </div>
                  <p class="text-indigo-400 font-black uppercase tracking-widest text-xs">جاري استرجاع البيانات من المصادر الأصلية...</p>
               </div>
             }

             @if (searchResult() && !isBusy()) {
               <div class="space-y-8 animate-in slide-in-from-bottom duration-700">
                  <div class="flex flex-col md:flex-row justify-between items-end gap-6">
                     <div class="text-right space-y-2">
                        <h3 class="text-2xl font-black text-white">نتائج البحث المسترجعة</h3>
                        <p class="text-slate-500 font-bold text-sm">تم العثور على {{ searchResult()?.sources?.length }} مصادر موثوقة في {{ searchTime() }} ثانية.</p>
                     </div>
                     <div class="flex gap-3">
                        <button (click)="exportWord()" class="flex items-center gap-3 bg-blue-600/10 text-blue-500 px-6 py-3 rounded-2xl font-black hover:bg-blue-600 hover:text-white transition border border-blue-500/20 shadow-lg">
                           <i class="fa-solid fa-file-word"></i> تصدير Word
                        </button>
                     </div>
                  </div>

                  <div id="capture-area" class="bg-slate-900 rounded-[4rem] p-10 md:p-20 border border-white/10 shadow-3xl space-y-16 relative overflow-hidden">
                     <!-- Elegant Header for Export -->
                     <div class="hidden print:block border-b border-white/10 pb-10 mb-10">
                        <h1 class="text-4xl font-black text-white mb-4">{{ currentQuery() }}</h1>
                        <p class="text-slate-400">تقرير بحث أكاديمي</p>
                        <p class="text-slate-400">المستوى: {{ selectedLevel() }} | اللغة: {{ selectedLang() }}</p>
                     </div>

                     <div class="prose prose-invert max-w-none text-right" [dir]="selectedLang() === 'ar' ? 'rtl' : 'ltr'">
                        @for (para of paragraphs(); track $index) {
                          <div class="space-y-6 mb-16 group relative">
                             <div class="absolute -right-8 top-0 w-1 h-full bg-indigo-500/20 rounded-full group-hover:bg-indigo-500 transition-colors"></div>
                             <p class="text-xl md:text-2xl text-slate-200 leading-[1.8] font-medium">
                                {{ para }}
                             </p>
                             @if (searchResult()?.sources?.[$index]) {
                               <div class="flex items-center justify-end gap-3 text-[10px] font-black text-indigo-400 uppercase tracking-widest bg-indigo-500/5 self-start px-4 py-2 rounded-full border border-indigo-500/10">
                                  <i class="fa-solid fa-link"></i>
                                  <a [href]="searchResult()?.sources?.[$index]?.uri" target="_blank" class="hover:underline">
                                     المصدر: {{ searchResult()?.sources?.[$index]?.title }}
                                  </a>
                               </div>
                             }
                          </div>
                        }
                     </div>

                     <!-- Sources List -->
                     <div class="pt-16 border-t border-white/5 space-y-8">
                        <div class="flex items-center justify-between">
                           <span class="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em]">Bibliography</span>
                           <h4 class="text-2xl font-black text-white text-right">قائمة المصادر الموثوقة</h4>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                           @for (source of searchResult()?.sources; track source.uri) {
                             <a [href]="source.uri" target="_blank" class="flex items-center justify-between p-6 rounded-3xl bg-white/5 border border-white/5 hover:border-indigo-500/30 transition group shadow-lg">
                                <i class="fa-solid fa-arrow-up-right-from-square text-slate-600 group-hover:text-indigo-400"></i>
                                <div class="text-right">
                                   <p class="text-sm font-black text-white truncate max-w-[200px] mb-1">{{ source.title }}</p>
                                   <p class="text-[10px] text-slate-500 truncate max-w-[250px]">{{ source.uri }}</p>
                                </div>
                             </a>
                           }
                        </div>
                     </div>
                     
                     <!-- Watermark for Export -->
                     <div class="absolute top-10 left-10 opacity-5 pointer-events-none">
                        <div class="text-6xl font-black text-white rotate-12">SmartEdge AI</div>
                     </div>
                  </div>
               </div>
             } @else if (!isBusy() && !searchResult()) {
               <div class="py-40 text-center space-y-8 opacity-20">
                  <i class="fa-solid fa-magnifying-glass text-8xl block"></i>
                  <p class="text-2xl font-black">ابدأ البحث الأكاديمي الآن</p>
               </div>
             }
          </div>
       </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .prose p { margin-bottom: 0; }
    .shadow-3xl { box-shadow: 0 40px 100px -20px rgba(0,0,0,0.5); }
  `]
})
export class ResearchPage {
  private ai = inject(AIService);
  searchResult = signal<{ text: string, sources: { title: string, uri: string }[] } | null>(null);
  paragraphs = signal<string[]>([]);
  isBusy = signal(false);
  searchTime = signal<string>('0');
  currentQuery = signal('');
  
  selectedLevel = signal('academic');
  selectedLang = signal<'ar' | 'en'>('ar');
  history = signal<SearchHistory[]>([]);

  levels = [
    { id: 'academic', label: 'أكاديمي' },
    { id: 'university', label: 'جامعي' },
    { id: 'high_school', label: 'ثانوي' },
    { id: 'summarized', label: 'ملخص' }
  ];

  constructor() {
    const saved = localStorage.getItem('smartedge_research_history');
    if (saved) this.history.set(JSON.parse(saved));

    effect(() => {
      localStorage.setItem('smartedge_research_history', JSON.stringify(this.history()));
    });
  }

  async search(query: string) {
    if (!query) return;
    
    this.currentQuery.set(query);
    const startTime = performance.now();
    this.isBusy.set(true);
    this.searchResult.set(null);
    
    try {
      const result = await this.ai.academicSearch(query, this.selectedLevel(), this.selectedLang());
      this.searchResult.set(result);
      
      this.ai.addXP(15); // Earn XP for research
      
      const paras = result.text.split('\n\n').filter(p => p.trim().length > 0);
      this.paragraphs.set(paras);
      
      const endTime = performance.now();
      this.searchTime.set(((endTime - startTime) / 1000).toFixed(2));

      // Save to history
      const historyItem: SearchHistory = {
        query,
        timestamp: new Date().toISOString(),
        level: this.selectedLevel(),
        language: this.selectedLang(),
        result
      };
      this.history.update(h => [historyItem, ...h.slice(0, 19)]);
    } catch (e) {
      console.error(e);
      alert('حدث خطأ أثناء البحث الأكاديمي. يرجى المحاولة لاحقاً.');
    } finally {
      this.isBusy.set(false);
    }
  }

  loadFromHistory(item: SearchHistory) {
    this.searchResult.set(item.result);
    this.paragraphs.set(item.result.text.split('\n\n').filter(p => p.trim().length > 0));
    this.currentQuery.set(item.query);
    this.selectedLevel.set(item.level);
    this.selectedLang.set(item.language as 'ar' | 'en');
  }

  clearHistory() {
    if (confirm('هل أنت متأكد من مسح سجل البحث؟')) {
      this.history.set([]);
    }
  }

  async exportWord() {
    const result = this.searchResult();
    if (!result) return;

    const doc = new Document({
      sections: [{
        properties: {
          page: {
            margin: { top: 720, right: 720, bottom: 720, left: 720 }
          }
        },
        children: [
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: this.currentQuery(),
                bold: true,
                color: "2563eb",
                size: 48,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: "تقرير بحث أكاديمي", size: 28, color: "64748b" }),
            ],
            spacing: { after: 400 }
          }),
          ...this.paragraphs().map(p => new Paragraph({
            alignment: this.selectedLang() === 'ar' ? AlignmentType.RIGHT : AlignmentType.LEFT,
            children: [new TextRun({ text: p, size: 24, font: "Arial" })],
            spacing: { before: 200, after: 200, line: 360 }
          })),
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            children: [new TextRun({ text: "Sources", bold: true, size: 32 })],
            spacing: { before: 400 }
          }),
          ...result.sources.map(s => new Paragraph({
            children: [
              new TextRun({ text: s.title, bold: true, size: 20 }),
              new TextRun({ text: ` (${s.uri})`, size: 18, color: "64748b" })
            ],
            spacing: { after: 100 }
          }))
        ],
      }],
    });

    const blob = await Packer.toBlob(doc);
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `research-${this.currentQuery()}.docx`;
    a.click();
    window.URL.revokeObjectURL(url);
  }
}
