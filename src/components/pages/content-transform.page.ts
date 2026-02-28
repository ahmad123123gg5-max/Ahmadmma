
import { Component, signal, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AIService } from '../../services/ai.service';
import { NotificationService } from '../../services/notification.service';

interface TransformHistory {
  id: string;
  timestamp: Date;
  type: string;
  source: string;
  result: unknown;
}

@Component({
  selector: 'app-content-transform-page',
  imports: [CommonModule],
  template: `
    <div class="min-h-screen bg-slate-950 p-4 md:p-8 font-sans text-slate-200">
      <div class="max-w-7xl mx-auto space-y-8">
        
        <!-- Header Section -->
        <header class="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/10 pb-8">
          <div class="space-y-2">
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 text-[10px] font-black uppercase tracking-widest border border-indigo-500/20">
              <i class="fa-solid fa-microchip"></i> AI Content Engine
            </div>
            <h1 class="text-4xl font-black text-white tracking-tight">مختبر تحويل المحتوى الذكي</h1>
            <p class="text-slate-400 font-medium max-w-xl">نظام متقدم لتحويل النصوص والمحاضرات إلى تنسيقات تعليمية وتفاعلية متعددة باستخدام الذكاء الاصطناعي.</p>
          </div>
          
          <div class="flex items-center gap-3">
            <button (click)="clearHistory()" class="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:text-rose-500 transition-colors">
              <i class="fa-solid fa-trash-can mr-1"></i> مسح السجل
            </button>
            <div class="h-8 w-[1px] bg-white/10 mx-2"></div>
            <div class="flex bg-slate-900 rounded-xl p-1 border border-white/10 shadow-sm">
              <button (click)="viewMode.set('editor')" [class.bg-indigo-600]="viewMode() === 'editor'" [class.text-white]="viewMode() === 'editor'" class="px-4 py-2 rounded-lg text-xs font-bold transition-all text-slate-400">المحرر</button>
              <button (click)="viewMode.set('history')" [class.bg-indigo-600]="viewMode() === 'history'" [class.text-white]="viewMode() === 'history'" class="px-4 py-2 rounded-lg text-xs font-bold transition-all text-slate-400">السجل</button>
            </div>
          </div>
        </header>

        <main class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          <!-- Left: Input & Config (4 cols) -->
          <section class="lg:col-span-4 space-y-6">
            <div class="bg-slate-900 rounded-3xl border border-white/10 shadow-xl overflow-hidden">
              <div class="p-6 border-b border-white/5 bg-slate-800/50 flex items-center justify-between">
                <h2 class="text-sm font-black text-white uppercase tracking-wider">المحتوى المصدر</h2>
                <div class="flex items-center gap-2">
                  @if (isRecording()) {
                    <span class="flex h-2 w-2 rounded-full bg-rose-500 animate-ping"></span>
                  }
                  <span class="text-[10px] font-bold text-slate-500">{{ contentInput.value.length }} حرف</span>
                </div>
              </div>
              <div class="p-6">
                <textarea #contentInput 
                  class="w-full h-80 bg-transparent text-slate-200 p-0 rounded-none border-none outline-none focus:ring-0 transition-all resize-none font-medium text-lg leading-relaxed placeholder:text-slate-700" 
                  placeholder="ألصق النص هنا أو اكتب فكرتك..."></textarea>
                
                <!-- Uploaded Files List -->
                @if (uploadedFiles().length > 0) {
                  <div class="mt-4 flex flex-wrap gap-2">
                    @for (file of uploadedFiles(); track file.name) {
                      <div class="flex items-center gap-2 px-3 py-1 bg-slate-800 rounded-lg border border-white/5 text-[10px] font-bold animate-in fade-in zoom-in duration-300">
                        <i class="fa-solid" [class.fa-file-audio]="file.type.includes('audio')" [class.fa-file]="!file.type.includes('audio')" class="text-indigo-400"></i>
                        <span class="truncate max-w-[100px]">{{ file.name }}</span>
                        <button (click)="removeFile(file)" class="text-rose-500 hover:text-rose-400"><i class="fa-solid fa-xmark"></i></button>
                      </div>
                    }
                  </div>
                }
              </div>
              <div class="p-4 bg-slate-800/30 border-t border-white/5 flex items-center justify-between">
                <div class="flex gap-4">
                  <button (click)="contentInput.value = ''" class="text-xs font-bold text-slate-500 hover:text-slate-300 transition-colors">تفريغ</button>
                  <button (click)="fileInput.click()" class="text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors flex items-center gap-1 group">
                    <i class="fa-solid fa-paperclip group-hover:rotate-12 transition-transform"></i> إرفاق ملفات (صوت، مستندات)
                  </button>
                  <input #fileInput type="file" (change)="onFileSelected($event)" class="hidden" multiple accept="audio/*,.pdf,.doc,.docx,.txt">
                </div>
                <div class="flex gap-2">
                   <button (click)="toggleRecording()" [class.text-rose-500]="isRecording()" class="p-2 rounded-full hover:bg-white/5 transition-colors" title="تسجيل صوتي">
                     <i class="fa-solid fa-microphone"></i>
                   </button>
                </div>
              </div>
            </div>

            <div class="bg-indigo-900 rounded-3xl p-8 text-white relative overflow-hidden shadow-2xl shadow-indigo-500/20">
              <div class="relative z-10 space-y-4">
                <div class="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-2xl">
                  <i class="fa-solid fa-bolt-lightning text-indigo-300"></i>
                </div>
                <h3 class="text-xl font-black">تحويل فوري</h3>
                <p class="text-indigo-100/70 text-sm font-medium leading-relaxed">اختر القالب المناسب لتحويل المحتوى الخاص بك في ثوانٍ معدودة.</p>
              </div>
              <i class="fa-solid fa-wand-magic-sparkles absolute -right-4 -bottom-4 text-8xl opacity-10 rotate-12"></i>
            </div>
          </section>

          <!-- Middle: Actions (2 cols) -->
          <section class="lg:col-span-2 space-y-3">
            <h2 class="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-4 px-2">قوالب التحويل</h2>
            
            @for (type of transformTypes; track type.id) {
              <button 
                (click)="transform(contentInput.value, type.id)" 
                [disabled]="isBusy() || (!contentInput.value.trim() && uploadedFiles().length === 0)"
                class="w-full group relative flex flex-col items-center justify-center p-6 rounded-2xl bg-slate-900 border border-white/10 hover:border-indigo-500 hover:shadow-2xl hover:shadow-indigo-500/10 transition-all disabled:opacity-30 disabled:hover:border-white/10 disabled:hover:shadow-none">
                <div class="w-10 h-10 rounded-xl bg-slate-800 group-hover:bg-indigo-500/20 flex items-center justify-center text-slate-500 group-hover:text-indigo-400 transition-colors mb-3">
                  <i [class]="type.icon"></i>
                </div>
                <span class="text-[11px] font-black text-slate-300 group-hover:text-indigo-400 transition-colors">{{ type.label }}</span>
                
                @if (isBusy() && activeType() === type.id) {
                  <div class="absolute inset-0 bg-slate-900/80 backdrop-blur-[1px] rounded-2xl flex items-center justify-center">
                    <div class="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                }
              </button>
            }
          </section>

          <!-- Right: Result/History (6 cols) -->
          <section class="lg:col-span-6">
            @if (viewMode() === 'editor') {
              <div class="bg-slate-900 rounded-[2.5rem] min-h-[600px] border border-white/10 shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in duration-500">
                <div class="p-6 border-b border-white/5 flex items-center justify-between bg-slate-800/30">
                  <div class="flex items-center gap-3">
                    <div class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                    <h2 class="text-sm font-black text-white uppercase tracking-wider">النتيجة المولدة</h2>
                  </div>
                  <div class="flex gap-2">
                    @if (result()) {
                      <button (click)="copyToClipboard()" class="p-2 rounded-xl bg-slate-800 text-slate-400 hover:bg-indigo-600 hover:text-white transition-all">
                        <i class="fa-solid fa-copy"></i>
                      </button>
                      <button (click)="downloadResult()" class="p-2 rounded-xl bg-slate-800 text-slate-400 hover:bg-indigo-600 hover:text-white transition-all" title="تحميل">
                        <i class="fa-solid fa-download"></i>
                      </button>
                      <button (click)="printResult()" class="p-2 rounded-xl bg-slate-800 text-slate-400 hover:bg-indigo-600 hover:text-white transition-all" title="طباعة / حفظ PDF">
                        <i class="fa-solid fa-print"></i>
                      </button>
                      <button (click)="toggleFullScreen()" class="p-2 rounded-xl bg-slate-800 text-slate-400 hover:bg-indigo-600 hover:text-white transition-all" title="ملء الشاشة">
                        <i class="fa-solid fa-expand"></i>
                      </button>
                    }
                  </div>
                </div>

                <div class="flex-1 p-8 relative overflow-y-auto max-h-[700px]">
                  @if (isBusy()) {
                    <div class="absolute inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-20">
                      <div class="text-center space-y-4">
                        <div class="relative">
                          <div class="w-16 h-16 border-4 border-indigo-900 rounded-full mx-auto"></div>
                          <div class="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin absolute inset-0 mx-auto"></div>
                        </div>
                        <p class="text-white font-black animate-pulse">جاري معالجة البيانات...</p>
                      </div>
                    </div>
                  }

                  @if (result()) {
                    <div class="animate-in slide-in-from-bottom duration-700">
                      <div class="prose prose-invert max-w-none">
                        <div class="whitespace-pre-wrap leading-relaxed text-slate-300 font-medium text-lg">{{ result() }}</div>
                      </div>
                    </div>
                  } @else {
                    <div class="h-full flex flex-col items-center justify-center text-center space-y-6 py-20">
                      <div class="w-24 h-24 rounded-full bg-slate-800 flex items-center justify-center text-4xl text-slate-700">
                        <i class="fa-solid fa-sparkles"></i>
                      </div>
                      <div class="space-y-2">
                        <p class="text-xl font-black text-white">جاهز للتحويل</p>
                        <p class="text-slate-500 font-medium max-w-xs">أدخل النص في الجهة المقابلة واختر نوع التحويل الذي تريده.</p>
                      </div>
                    </div>
                  }
                </div>
              </div>
            } @else {
              <div class="space-y-4 animate-in fade-in slide-in-from-right duration-500">
                <h2 class="text-sm font-black text-white uppercase tracking-wider mb-6 px-4">سجل التحويلات الأخيرة</h2>
                
                @for (item of history(); track item.id) {
                  <div class="bg-slate-900 p-6 rounded-3xl border border-white/10 shadow-xl hover:border-indigo-500/50 transition-all group">
                    <div class="flex items-start justify-between mb-4">
                      <div class="flex items-center gap-4">
                        <div class="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                          <i [class]="getIconForType(item.type)"></i>
                        </div>
                        <div>
                          <h4 class="text-sm font-black text-white">{{ getLabelForType(item.type) }}</h4>
                          <p class="text-[10px] font-bold text-slate-500">{{ item.timestamp | date:'short' }}</p>
                        </div>
                      </div>
                      <button (click)="restoreHistory(item)" class="text-xs font-black text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity">استعادة</button>
                    </div>
                    <p class="text-xs text-slate-400 font-medium line-clamp-2">{{ item.source }}</p>
                  </div>
                } @empty {
                  <div class="bg-slate-900 rounded-[2.5rem] p-20 border border-white/10 border-dashed text-center space-y-4">
                    <i class="fa-solid fa-clock-rotate-left text-4xl text-slate-800"></i>
                    <p class="text-slate-600 font-bold">لا يوجد سجل عمليات حتى الآن</p>
                  </div>
                }
              </div>
            }
          </section>
        </main>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .prose { font-family: 'Inter', sans-serif; }
    ::-webkit-scrollbar { width: 6px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
    ::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.2); }
  `]
})
export class ContentTransformPage {
  private ai = inject(AIService);
  private ns = inject(NotificationService);
  
  result = signal<unknown>(null);
  isBusy = signal(false);
  viewMode = signal<'editor' | 'history'>('editor');
  activeType = signal<string | null>(null);
  lastType = signal<string | null>(null);
  
  isRecording = signal(false);
  uploadedFiles = signal<File[]>([]);
  
  mediaRecorder: MediaRecorder | null = null;
  audioChunks: Blob[] = [];

  history = signal<TransformHistory[]>(JSON.parse(localStorage.getItem('transform_history') || '[]'));

  transformTypes = [
    { id: 'transcribe', label: 'تفريغ صوتي ذكي', icon: 'fa-solid fa-file-audio' },
    { id: 'summary', label: 'ملخص تنفيذي', icon: 'fa-solid fa-align-left' }
  ];

  constructor() {
    effect(() => {
      localStorage.setItem('transform_history', JSON.stringify(this.history()));
    });
  }

  async toggleRecording() {
    if (this.isRecording()) {
      this.mediaRecorder?.stop();
      this.isRecording.set(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        this.mediaRecorder = new MediaRecorder(stream);
        this.audioChunks = [];
        
        this.mediaRecorder.ondataavailable = (e) => this.audioChunks.push(e.data);
        this.mediaRecorder.onstop = async () => {
          const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
          const reader = new FileReader();
          reader.onload = async (e: ProgressEvent<FileReader>) => {
            const base64 = (e.target?.result as string).split(',')[1];
            this.isBusy.set(true);
            try {
              const text = await this.ai.transcribeAudio(base64, 'audio/webm');
              const textarea = document.querySelector('textarea') as HTMLTextAreaElement;
              textarea.value += (textarea.value ? '\n' : '') + text;
            } catch (err) {
              console.error('Transcription failed', err);
              alert('فشل التفريغ الصوتي. يرجى المحاولة مرة أخرى.');
            } finally {
              this.isBusy.set(false);
            }
          };
          reader.readAsDataURL(audioBlob);
        };
        
        this.mediaRecorder.start();
        this.isRecording.set(true);
      } catch (err) {
        console.error('Recording failed', err);
        alert('يرجى السماح بالوصول إلى الميكروفون.');
      }
    }
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const files = input.files;
    if (files && files.length > 0) {
      // Fast update using spread
      const newFiles = Array.from(files) as File[];
      this.uploadedFiles.update(f => [...f, ...newFiles]);
      
      // Reset input value to allow re-selecting same file
      input.value = '';
    }
  }

  removeFile(file: File) {
    this.uploadedFiles.update(f => f.filter(x => x !== file));
  }

  async transform(text: string, type: string) {
    if (!text.trim() && this.uploadedFiles().length === 0) return;
    
    this.isBusy.set(true);
    this.activeType.set(type);
    this.lastType.set(type);
    this.viewMode.set('editor');

    try {
      let prompt = text;
      if (type === 'transcribe') {
        prompt = `Transcribe and clean up the following text or content. If it's audio-related, provide a clear, verbatim transcription. Content: ${text}`;
      } else if (type === 'summary') {
        prompt = `Provide a professional executive summary of the following content: ${text}`;
      }

      const res = await this.ai.transformContent(prompt, type);
      this.result.set(res);
      
      // Add to history
      const newEntry: TransformHistory = {
        id: Math.random().toString(36).substring(7),
        timestamp: new Date(),
        type,
        source: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
        result: this.result()
      };
      
      this.history.update(h => [newEntry, ...h.slice(0, 19)]);

      // Trigger notification
      this.ns.show(
        this.ai.currentLanguage() === 'ar' ? 'اكتمل التحويل' : 'Transformation Complete',
        this.ai.currentLanguage() === 'ar' ? `تم تحويل المحتوى بنجاح إلى ${this.getLabelForType(type)}` : `Content successfully transformed to ${this.getLabelForType(type)}`,
        'success',
        'fa-wand-magic-sparkles'
      );
    } catch (error) {
      console.error('Transformation failed', error);
    } finally {
      this.isBusy.set(false);
      this.activeType.set(null);
    }
  }

  getIconForType(type: string) {
    return this.transformTypes.find(t => t.id === type)?.icon || 'fa-solid fa-file';
  }

  getLabelForType(type: string) {
    return this.transformTypes.find(t => t.id === type)?.label || 'تحويل';
  }

  restoreHistory(item: TransformHistory) {
    this.result.set(item.result);
    this.lastType.set(item.type);
    this.viewMode.set('editor');
  }

  clearHistory() {
    if (confirm('هل أنت متأكد من مسح السجل بالكامل؟')) {
      this.history.set([]);
    }
  }

  copyToClipboard() {
    const text = typeof this.result() === 'string' ? (this.result() as string) : JSON.stringify(this.result(), null, 2);
    navigator.clipboard.writeText(text);
    alert('تم النسخ إلى الحافظة');
  }

  downloadResult() {
    const text = typeof this.result() === 'string' ? (this.result() as string) : JSON.stringify(this.result(), null, 2);
    const blob = new Blob([text], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transform_${this.lastType()}_${new Date().getTime()}.txt`;
    a.click();
  }

  toggleFullScreen() {
    const el = document.querySelector('.lg\\:col-span-6');
    if (el?.requestFullscreen) {
      el.requestFullscreen();
    }
  }

  printResult() {
    window.print();
  }
}
