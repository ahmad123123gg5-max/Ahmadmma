
import { Component, signal, inject, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AIService, QuizQuestion } from '../../services/ai.service';
import { NotificationService } from '../../services/notification.service';

type QuizView = 'home' | 'config' | 'active' | 'results' | 'review';

export interface QuizAttempt {
  id: string;
  date: number;
  score: number;
  xpChange: number;
  questions: QuizQuestion[];
  userAnswers: (number | null)[];
}

export interface SavedMaterial {
  id:string;
  name: string;
  history: QuizAttempt[];
}

@Component({
  selector: 'app-quiz-page',
  imports: [CommonModule],
  template: `
    <div class="w-full h-full p-0 m-0">
      
      <!-- AI Assistant Modal -->
      @if (aiHelpContext()) {
        <div class="fixed inset-0 bg-black/70 backdrop-blur-lg z-[200] flex items-center justify-center animate-in fade-in duration-300">
          <div class="bg-slate-900 w-full max-w-2xl h-[80vh] rounded-[3rem] border border-white/10 shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-500">
             <div class="p-6 border-b border-white/5 flex justify-between items-center bg-slate-950/50">
                <div class="flex items-center gap-4">
                   <div class="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center text-white text-xl"><i class="fa-solid fa-brain"></i></div>
                   <h3 class="font-black text-white">شرح إضافي من المساعد الذكي</h3>
                </div>
                <button (click)="aiHelpContext.set(null)" class="w-10 h-10 rounded-full glass hover:bg-rose-500 transition"><i class="fa-solid fa-xmark"></i></button>
             </div>
             <div class="flex-1 overflow-y-auto p-8 space-y-6 no-scrollbar">
                <div class="bg-slate-800 p-6 rounded-xl border border-white/5">
                   <p class="text-xs font-black text-indigo-400 mb-2">السؤال الأصلي</p>
                   <p class="text-white font-bold">{{ aiHelpContext()?.q.q }}</p>
                </div>
                @for (msg of aiHelpHistory(); track $index) {
                  <div class="flex" [class.justify-end]="msg.role === 'user'">
                    <div [class.bg-indigo-600]="msg.role === 'user'" 
                         [class.bg-slate-800]="msg.role !== 'user'"
                         class="p-4 rounded-xl max-w-[85%] text-white font-medium">{{ msg.text }}</div>
                  </div>
                }
             </div>
             <div class="p-4 bg-slate-950/50 border-t border-white/5">
                <div class="flex gap-2">
                   <input #aiInput (keyup.enter)="sendAiHelp(aiInput.value); aiInput.value = ''" placeholder="اطلب توضيحاً أكثر..." class="flex-1 bg-slate-800 p-4 rounded-xl text-white outline-none border-none focus:ring-2 ring-indigo-500">
                   <button (click)="sendAiHelp(aiInput.value); aiInput.value = ''" class="w-12 bg-indigo-600 rounded-xl text-white font-black"><i class="fa-solid fa-paper-plane"></i></button>
                </div>
             </div>
          </div>
        </div>
      }

      @switch (view()) {
        <!-- HOME VIEW -->
        @case ('home') {
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8 h-full">
            <div class="lg:col-span-1 bg-slate-900 rounded-[2rem] md:rounded-[2.5rem] border border-white/5 p-6 md:p-8 flex flex-col">
               <h3 class="text-lg md:text-xl font-black text-white mb-6">المواد المحفوظة</h3>
               <div class="flex-1 overflow-y-auto space-y-3 no-scrollbar mb-8">
                  @for (material of savedMaterials(); track material.id) {
                    <button (click)="selectMaterial(material)" 
                            class="w-full text-right p-4 rounded-xl border border-white/5 flex items-center gap-4 text-white hover:bg-white/10 transition"
                            [class.bg-indigo-600]="selectedMaterial()?.id === material.id">
                      <i class="fa-solid fa-book text-indigo-400"></i>
                      <span class="text-sm font-bold">{{ material.name }}</span>
                    </button>
                  }
                  @if (savedMaterials().length === 0) {
                    <div class="text-center p-8 opacity-40">
                      <p class="text-xs">سيتم عرض المواد هنا بعد إنشاء أول اختبار.</p>
                    </div>
                  }
               </div>
            </div>
            <div class="lg:col-span-2 bg-slate-900 rounded-[2rem] md:rounded-[2.5rem] border border-white/5 p-6 md:p-8">
               @if (selectedMaterial()) {
                <div class="animate-in fade-in flex flex-col h-full">
                    <div class="flex justify-between items-center mb-8">
                        <h2 class="text-2xl md:text-3xl font-black text-white">{{ selectedMaterial()?.name }}</h2>
                        <button (click)="selectedMaterial.set(null)" class="text-slate-400 font-bold flex items-center gap-2 hover:text-white transition"><i class="fa-solid fa-xmark"></i> إغلاق</button>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-6 md:gap-8 mb-8 bg-slate-950 p-6 rounded-2xl border border-white/5">
                        <div class="flex flex-col items-center justify-center">
                            <div class="relative w-24 h-24 md:w-32 md:h-32">
                                <svg class="w-full h-full transform -rotate-90">
                                <circle class="text-slate-800" stroke-width="8" stroke="currentColor" fill="transparent" r="44" cx="48" cy="48" class="md:hidden"></circle>
                                <circle class="text-slate-800" stroke-width="10" stroke="currentColor" fill="transparent" r="58" cx="64" cy="64" class="hidden md:block"></circle>
                                
                                <circle [class]="getScoreColor(averageScore())" stroke-width="8" [attr.stroke-dasharray]="276" [attr.stroke-dashoffset]="276 * (1 - averageScore() / 100)" stroke-linecap="round" stroke="currentColor" fill="transparent" r="44" cx="48" cy="48" class="md:hidden"></circle>
                                <circle [class]="getScoreColor(averageScore())" stroke-width="10" [attr.stroke-dasharray]="364" [attr.stroke-dashoffset]="364 * (1 - averageScore() / 100)" stroke-linecap="round" stroke="currentColor" fill="transparent" r="58" cx="64" cy="64" class="hidden md:block"></circle>
                                </svg>
                                <div class="absolute inset-0 flex flex-col items-center justify-center">
                                <span class="text-xl md:text-3xl font-black" [class]="getScoreColor(averageScore())">{{ averageScore() }}%</span>
                                </div>
                            </div>
                             <p class="text-[10px] md:text-xs font-bold text-slate-400 mt-2 uppercase">متوسط الأداء</p>
                        </div>
                        <div class="flex flex-col justify-center gap-4">
                           <button (click)="createQuizForMaterial(selectedMaterial())" class="w-full bg-indigo-600 text-white rounded-2xl p-4 md:p-6 font-black text-lg md:text-xl flex justify-between items-center hover:scale-[1.02] transition shadow-xl">
                              <span>إنشاء اختبار جديد</span> <i class="fa-solid fa-plus"></i>
                           </button>
                           <div class="text-center p-3 md:p-4 bg-slate-800 rounded-xl">
                             <p class="text-[10px] md:text-xs font-bold text-slate-400 uppercase">مجموع الاختبارات</p>
                             <p class="text-xl md:text-2xl font-black text-white">{{ selectedMaterial()?.history.length }}</p>
                           </div>
                        </div>
                    </div>
                    <h3 class="text-xl font-black text-white mb-6">سجل الاختبارات</h3>
                    <div class="flex-1 overflow-y-auto space-y-4 no-scrollbar">
                        @for(attempt of selectedMaterial()?.history; track attempt.id) {
                            <button (click)="reviewAttempt(attempt)" 
                                    class="w-full bg-slate-950 p-4 rounded-xl border border-white/5 flex items-center justify-between text-white hover:bg-white/5 transition">
                                <div class="flex items-center gap-4">
                                <i class="fa-solid fa-history text-indigo-400"></i>
                                <span class="text-sm font-bold">اختبار بتاريخ {{ formatDate(attempt.date) }}</span>
                                </div>
                                <div class="flex items-center gap-6">
                                   <span class="text-lg font-bold" [class]="getScoreColor(attempt.score)">{{ attempt.score }}%</span>
                                   <i class="fa-solid fa-chevron-left text-xs opacity-30"></i>
                                </div>
                            </button>
                        }
                    </div>
                </div>
               } @else {
                <div class="flex flex-col h-full animate-in fade-in">
                   <button (click)="view.set('config')" class="w-full bg-indigo-600 text-white rounded-2xl p-8 font-black text-2xl flex justify-between items-center hover:scale-[1.02] transition shadow-xl mb-8">
                      <span>إنشاء اختبار جديد</span> <i class="fa-solid fa-plus"></i>
                   </button>
                   <div class="flex-1 flex flex-col items-center justify-center text-center p-10 opacity-50 border-2 border-dashed border-white/5 rounded-2xl">
                     <i class="fa-solid fa-arrow-left text-5xl mb-6 text-indigo-500"></i>
                     <h3 class="text-xl font-bold text-white">ابدأ رحلتك المعرفية</h3>
                     <p class="text-sm text-slate-400">اختر مادة من القائمة على اليمين لمراجعة أدائك، أو قم بإنشاء اختبار جديد تماماً.</p>
                   </div>
                </div>
               }
            </div>
          </div>
        }
        <!-- CONFIG VIEW -->
        @case ('config') {
          <div class="bg-slate-900 rounded-[2rem] md:rounded-[2.5rem] border border-white/5 p-6 md:p-8 animate-in fade-in relative">
             <!-- Loading Overlay -->
            @if (isBusy()) {
              <div class="absolute inset-0 bg-slate-900/80 backdrop-blur-lg z-50 flex flex-col items-center justify-center animate-in fade-in rounded-[2.5rem]">
                <div class="w-full max-w-lg text-center">
                  <h3 class="text-3xl font-black text-white mb-4">{{ loadingMessage() }}</h3>
                  <div class="w-full bg-slate-800 rounded-full h-4 shadow-inner border border-white/5">
                    <div class="bg-indigo-600 h-full rounded-full transition-all duration-300" [style.width.%]="loadingProgress()"></div>
                  </div>
                  <p class="text-white font-black text-2xl mt-4">{{ loadingProgress().toFixed(0) }}%</p>
                  <p class="text-sm text-slate-400 mt-2">نحن نستخدم الذكاء الاصطناعي لتصميم اختبار دقيق من ملفاتك. قد يستغرق هذا بضع لحظات.</p>
                </div>
              </div>
            }

             <button (click)="view.set('home')" class="text-slate-400 font-bold mb-8 flex items-center gap-2 hover:text-white transition"><i class="fa-solid fa-arrow-right"></i> العودة</button>
             <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div class="space-y-6">
                  <input #subject [value]="activeSubject()" [readonly]="activeSubject()" placeholder="اسم المادة" class="w-full p-5 bg-slate-950 rounded-xl border border-white/10 outline-none focus:ring-2 ring-indigo-500 text-white" [class.cursor-not-allowed]="activeSubject()">
                  <input #timer type="number" placeholder="الوقت بالدقائق" class="w-full p-5 bg-slate-950 rounded-xl border border-white/10 outline-none focus:ring-2 ring-indigo-500 text-white" value="10">
                  <input #count type="number" placeholder="عدد الأسئلة (الأقصى 50)" class="w-full p-5 bg-slate-950 rounded-xl border border-white/10 outline-none focus:ring-2 ring-indigo-500 text-white" value="10" min="1" max="50">
                  <select #lang (change)="quizLanguage.set(lang.value === 'English' ? 'en' : 'ar')" class="w-full p-5 bg-slate-950 rounded-xl border border-white/10 outline-none focus:ring-2 ring-indigo-500 text-white">
                    <option value="Arabic">العربية</option>
                    <option value="English">English</option>
                  </select>
                  <select class="w-full p-5 bg-slate-950 rounded-xl border border-white/10 outline-none focus:ring-2 ring-indigo-500 text-white">
                    <option>سهل</option> <option>متوسط</option> <option>صعب</option> <option>أسطوري</option>
                  </select>
                  <select #qType (change)="quizType.set(qType.value === 'true_false' ? 'true_false' : 'mcq')" class="w-full p-5 bg-slate-950 rounded-xl border border-white/10 outline-none focus:ring-2 ring-indigo-500 text-white">
                    <option value="mcq">أسئلة متعددة الخيارات</option> 
                    <option value="true_false">صح / خطأ</option>
                  </select>
                </div>
                <div class="flex flex-col gap-4">
                  <div class="flex-1 border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center text-slate-500 relative cursor-pointer hover:border-indigo-500 transition">
                    <input type="file" multiple (change)="onFileSelected($event)" class="absolute inset-0 w-full h-full opacity-0 cursor-pointer">
                    @if (selectedFiles().length === 0) {
                      <div class="text-center">
                        <i class="fa-solid fa-upload text-4xl mb-4"></i>
                        <p class="font-bold">ارفع ملف (PDF, Docs, Images)</p>
                      </div>
                    } @else {
                      <div class="w-full h-full flex flex-col p-6 text-center">
                          <div class="shrink-0 mb-4">
                              <i class="fa-solid fa-check-circle text-4xl text-emerald-500"></i>
                              <p class="font-bold text-white mt-2">{{ selectedFiles().length }} ملفات تم تحديدها بنجاح</p>
                          </div>
                          <div class="flex-1 overflow-y-auto space-y-2 no-scrollbar text-right pr-2">
                              @for (file of selectedFiles(); track file; let i = $index) {
                                  <div class="bg-slate-800 p-3 rounded-lg flex items-center gap-3 text-sm border border-white/5 justify-between">
                                      <div class="flex items-center gap-3 flex-1 min-w-0 justify-end">
                                        <span class="text-slate-200 font-medium truncate text-right">{{ file.name }}</span>
                                        <i class="fa-solid fa-file-lines text-indigo-400"></i>
                                      </div>
                                      <button (click)="removeFile($event, i)" class="w-8 h-8 rounded-full text-rose-500 hover:bg-rose-500/20 transition-colors flex items-center justify-center shrink-0">
                                          <i class="fa-solid fa-trash-can text-xs"></i>
                                      </button>
                                  </div>
                              }
                          </div>
                          <p class="text-xs text-slate-500 mt-4 shrink-0">انقر في أي مكان في هذا الصندوق لإضافة المزيد من الملفات</p>
                      </div>
                    }
                  </div>
                  <button (click)="startQuizGeneration(subject.value, count.value, timer.value)" [disabled]="isBusy()" class="w-full bg-indigo-600 text-white rounded-2xl p-6 font-black text-xl hover:scale-[1.02] transition shadow-xl disabled:opacity-50">
                    {{ isBusy() ? 'جاري التحميل...' : 'ابدأ الاختبار الذكي' }}
                  </button>
                </div>
             </div>
          </div>
        }
        <!-- ACTIVE VIEW -->
        @case ('active') {
          <div class="bg-slate-900 rounded-[2rem] md:rounded-[2.5rem] border border-white/5 p-6 md:p-8 animate-in fade-in h-full flex flex-col">
            <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
              <div class="flex items-center gap-4">
                <span class="font-black text-indigo-400 text-sm md:text-base">سؤال {{ currentQuestionIndex() + 1 }} / {{ questions().length }}</span>
                <div class="flex items-center gap-2 bg-slate-800 px-3 py-1.5 md:px-4 md:py-2 rounded-full border border-white/10">
                  <i class="fa-solid fa-clock text-rose-400 animate-pulse text-sm md:text-base"></i>
                  <span class="font-mono font-bold text-white text-sm md:text-base">{{ formatTime(timeLeft()) }}</span>
                </div>
              </div>
              <span class="font-black text-white text-sm md:text-base">{{ activeSubject() }}</span>
            </div>
            <div class="w-full h-1.5 md:h-2 bg-slate-800 rounded-full mb-8"><div class="h-full bg-indigo-500 rounded-full transition-all duration-300" [style.width.%]="(currentQuestionIndex() + 1) / questions().length * 100"></div></div>
            
            <div class="flex-1 animate-in fade-in">
              <h3 class="text-xl md:text-3xl font-bold text-white mb-6 md:mb-10 leading-relaxed" [class.text-right]="quizLanguage() === 'ar'">{{ questions()[currentQuestionIndex()].q }}</h3>
              <div class="space-y-3 md:space-y-4">
                @for (opt of questions()[currentQuestionIndex()].o; track opt; let i = $index) {
                  <button (click)="selectAnswer(i)" 
                          [class.border-indigo-500]="userAnswers()[currentQuestionIndex()] === i"
                          [class.bg-indigo-900/50]="userAnswers()[currentQuestionIndex()] === i"
                          class="w-full p-4 md:p-6 rounded-xl border-2 border-slate-800 hover:border-indigo-500 transition text-white font-semibold text-sm md:text-base"
                          [class.text-right]="quizLanguage() === 'ar'">
                    {{ opt }}
                  </button>
                }
              </div>
            </div>

            <div class="mt-auto pt-8" [class.text-right]="quizLanguage() === 'ar'">
              @if (currentQuestionIndex() < questions().length - 1) {
                <button (click)="nextQuestion()" [disabled]="userAnswers()[currentQuestionIndex()] === null" class="bg-indigo-600 text-white px-10 py-4 rounded-xl font-black disabled:opacity-30">
                  {{ quizLanguage() === 'ar' ? 'التالي' : 'Next' }}
                </button>
              } @else {
                <button (click)="finishQuiz()" [disabled]="userAnswers()[currentQuestionIndex()] === null" class="bg-emerald-600 text-white px-10 py-4 rounded-xl font-black disabled:opacity-30">
                  {{ quizLanguage() === 'ar' ? 'إنهاء وتسليم' : 'Finish & Submit' }}
                </button>
              }
            </div>
          </div>
        }
        <!-- RESULTS VIEW -->
        @case ('results') {
          <div class="bg-slate-900 rounded-[2.5rem] border border-white/5 p-8 animate-in fade-in h-full overflow-y-auto no-scrollbar">
             <div class="text-center mb-8">
                <h2 class="text-4xl font-black text-white">النتيجة النهائية</h2>
                <p class="text-6xl font-black my-4" [class]="getScoreColor(finalScore())">{{ finalScore() }}<span class="text-2xl">%</span></p>
                <div class="w-full h-4 bg-slate-800 rounded-full"><div class="h-full rounded-full" [class.bg-emerald-500]="finalScore() >= 80" [class.bg-amber-500]="finalScore() >= 50 && finalScore() < 80" [class.bg-rose-500]="finalScore() < 50" [style.width.%]="finalScore()"></div></div>
                <p class="mt-4 font-bold text-lg" [class.text-emerald-400]="xpChange() >= 0" [class.text-rose-400]="xpChange() < 0">
                   {{ xpChange() >= 0 ? '+' : '' }}{{ xpChange() }} XP {{ xpChange() >= 0 ? '🎉' : '💔' }}
                </p>
             </div>
             
             <div class="space-y-6">
                @for (q of questions(); track q.q; let i = $index) {
                  <div class="bg-slate-950 p-6 rounded-2xl border border-white/5 relative">
                     @if (userAnswers()[i] === null) {
                        <div class="absolute top-4 left-4 bg-rose-500/20 text-rose-400 text-[10px] font-black px-2 py-1 rounded-md border border-rose-500/30 uppercase">
                           {{ quizLanguage() === 'ar' ? 'غير مجاب' : 'Not Answered' }}
                        </div>
                     }
                     <p class="font-bold text-white mb-4" [class.pr-16]="userAnswers()[i] === null">{{ i + 1 }}. {{ q.q }}</p>
                     @for (opt of q.o; track opt; let j = $index) {
                       <div class="p-3 my-1 rounded-lg text-sm font-semibold"
                            [class.bg-emerald-500/20]="j === q.a"
                            [class.text-emerald-300]="j === q.a"
                            [class.bg-rose-500/20]="j !== q.a && j === userAnswers()[i]"
                            [class.text-rose-300]="j !== q.a && j === userAnswers()[i]">
                          {{ opt }}
                       </div>
                     }
                     <div class="mt-4 pt-4 border-t border-white/10 text-xs text-slate-400">
                        <p><span class="font-bold text-indigo-400">الشرح:</span> {{ q.e }}</p>
                        <button (click)="aiHelpContext.set({q, a: userAnswers()[i]})" class="text-indigo-400 font-bold mt-2 hover:underline"><i class="fa-solid fa-brain"></i> اسأل المساعد الذكي</button>
                     </div>
                  </div>
                }
             </div>
             <div class="text-center mt-8">
                <button (click)="reset()" class="bg-indigo-600 px-10 py-4 rounded-xl font-black text-white">العودة للرئيسية</button>
             </div>
          </div>
        }
        <!-- REVIEW VIEW -->
        @case ('review') {
          <div class="bg-slate-900 rounded-[2.5rem] border border-white/5 p-8 animate-in fade-in h-full overflow-y-auto no-scrollbar">
             <div class="flex justify-between items-center mb-8">
                <button (click)="view.set('home')" class="text-slate-400 font-bold flex items-center gap-2 hover:text-white transition"><i class="fa-solid fa-arrow-right"></i> العودة للسجل</button>
                <div class="text-center">
                   <h2 class="text-2xl font-black text-white">مراجعة الاختبار</h2>
                   <p class="text-xs text-slate-400 font-bold">{{ formatDate(activeAttempt()?.date || 0) }}</p>
                </div>
                <div class="text-2xl font-black" [class]="getScoreColor(activeAttempt()?.score || 0)">{{ activeAttempt()?.score }}%</div>
             </div>

             <div class="space-y-6">
                @for (q of activeAttempt()?.questions; track q.q; let i = $index) {
                  <div class="bg-slate-950 p-6 rounded-2xl border border-white/5 relative">
                     @if (activeAttempt()?.userAnswers?.[i] === null) {
                        <div class="absolute top-4 left-4 bg-rose-500/20 text-rose-400 text-[10px] font-black px-2 py-1 rounded-md border border-rose-500/30 uppercase">
                           {{ quizLanguage() === 'ar' ? 'غير مجاب' : 'Not Answered' }}
                        </div>
                     }
                     <p class="font-bold text-white mb-4" [class.pr-16]="activeAttempt()?.userAnswers?.[i] === null">{{ i + 1 }}. {{ q.q }}</p>
                     @for (opt of q.o; track opt; let j = $index) {
                       <div class="p-3 my-1 rounded-lg text-sm font-semibold"
                            [class.bg-emerald-500/20]="j === q.a"
                            [class.text-emerald-300]="j === q.a"
                            [class.bg-rose-500/20]="j !== q.a && j === activeAttempt()?.userAnswers?.[i]"
                            [class.text-rose-300]="j !== q.a && j === activeAttempt()?.userAnswers?.[i]">
                          {{ opt }}
                       </div>
                     }
                     <div class="mt-4 pt-4 border-t border-white/10 text-xs text-slate-400">
                        <p><span class="font-bold text-indigo-400">الشرح:</span> {{ q.e }}</p>
                        <button (click)="aiHelpContext.set({q, a: activeAttempt()?.userAnswers?.[i] || null})" class="text-indigo-400 font-bold mt-2 hover:underline"><i class="fa-solid fa-brain"></i> اسأل المساعد الذكي</button>
                     </div>
                  </div>
                }
             </div>
          </div>
        }
      }
    </div>
  `
})
export class QuizPage {
  private ai = inject(AIService);
  private ns = inject(NotificationService);
  private QUIZ_STORAGE_KEY = 'smartedge_quiz_materials_v1';

  view = signal<QuizView>('home');
  isBusy = signal(false);
  questions = signal<QuizQuestion[]>([]);
  userAnswers = signal<(number | null)[]>([]);
  currentQuestionIndex = signal(0);
  finalScore = signal(0);
  xpChange = signal(0);
  selectedFiles = signal<File[]>([]);
  quizLanguage = signal<'ar' | 'en'>('ar');
  quizType = signal<'mcq' | 'true_false'>('mcq');
  quizDuration = signal<number>(10);
  timeLeft = signal<number>(0);
  private timerInterval: ReturnType<typeof setInterval> | null = null;
  
  // Loading state
  loadingProgress = signal(0);
  loadingMessage = signal('');
  
  // Material & History State
  savedMaterials = signal<SavedMaterial[]>([]);
  selectedMaterial = signal<SavedMaterial | null>(null);
  activeAttempt = signal<QuizAttempt | null>(null);
  activeSubject = signal('');

  // AI Assistant state
  aiHelpContext = signal<{ q: QuizQuestion, a: number | null } | null>(null);
  aiHelpHistory = signal<{ role: 'user' | 'model', text: string }[]>([]);
  isAiHelping = signal(false);

  averageScore = computed(() => {
    const history = this.selectedMaterial()?.history;
    if (!history || history.length === 0) return 0;
    const total = history.reduce((acc, curr) => acc + curr.score, 0);
    return Math.round(total / history.length);
  });

  constructor() {
    this.loadMaterials();
    effect(() => this.saveMaterials());
  }

  private loadMaterials() {
    const saved = localStorage.getItem(this.QUIZ_STORAGE_KEY);
    if (saved) {
      try { this.savedMaterials.set(JSON.parse(saved)); } catch (e) { console.error(e); }
    }
  }

  private saveMaterials() {
    localStorage.setItem(this.QUIZ_STORAGE_KEY, JSON.stringify(this.savedMaterials()));
  }

  selectMaterial(material: SavedMaterial) {
    this.selectedMaterial.set(material);
  }

  reviewAttempt(attempt: QuizAttempt) {
    this.activeAttempt.set(attempt);
    this.view.set('review');
  }

  createQuizForMaterial(material: SavedMaterial | null) {
    if (!material) return;
    this.activeSubject.set(material.name);
    this.view.set('config');
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      const newFiles = Array.from(input.files);
      this.selectedFiles.update(currentFiles => {
        const uniqueNewFiles = newFiles.filter(newFile => 
          !currentFiles.some(currentFile => 
            currentFile.name === newFile.name && 
            currentFile.size === newFile.size && 
            currentFile.lastModified === newFile.lastModified
          )
        );
        return [...currentFiles, ...uniqueNewFiles];
      });
    }
    input.value = '';
  }
  
  removeFile(event: Event, indexToRemove: number) {
    event.preventDefault();
    event.stopPropagation();
    this.selectedFiles.update(currentFiles =>
      currentFiles.filter((_, index) => index !== indexToRemove)
    );
  }

  async startQuizGeneration(topic: string, countStr: string, durationStr: string) {
    const count = Math.min(Math.max(parseInt(countStr) || 5, 1), 50);
    const duration = parseInt(durationStr) || 10;
    const hasFiles = this.selectedFiles().length > 0;

    if (!topic.trim()) {
        alert(this.quizLanguage() === 'ar' ? 'يرجى إدخال اسم المادة.' : 'Please enter the subject name.');
        return;
    }
    
    this.activeSubject.set(topic);
    this.quizDuration.set(duration);
    this.isBusy.set(true);
    
    try {
        const fileData: { data: string, mimeType: string }[] = [];
        
        if (hasFiles) {
            this.loadingMessage.set(this.quizLanguage() === 'ar' ? 'جاري قراءة الملفات...' : 'Reading files...');
            this.loadingProgress.set(10);
            
            for (const file of this.selectedFiles()) {
                const base64 = await this.fileToBase64(file);
                fileData.push({
                    data: base64.split(',')[1],
                    mimeType: file.type
                });
            }
        }

        this.loadingMessage.set(this.quizLanguage() === 'ar' ? 'جاري إنشاء أسئلة الاختبار...' : 'Generating quiz questions...');
        this.loadingProgress.set(50);

        const q = await this.ai.generateQuiz(topic, count, fileData, this.quizLanguage(), this.quizType());
        this.questions.set(q);
        this.userAnswers.set(new Array(q.length).fill(null));
        this.currentQuestionIndex.set(0);
        this.startTimer(duration);
        this.view.set('active');
    } catch (error) {
        console.error('Quiz generation failed:', error);
        alert(this.quizLanguage() === 'ar' ? 'فشل إنشاء الاختبار. حاول مرة أخرى.' : 'Failed to generate quiz. Try again.');
    } finally {
        this.isBusy.set(false);
        this.loadingProgress.set(0);
        this.loadingMessage.set('');
    }
  }

  private fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  }

  private startTimer(minutes: number) {
    this.timeLeft.set(minutes * 60);
    if (this.timerInterval) clearInterval(this.timerInterval);
    
    this.timerInterval = setInterval(() => {
      this.timeLeft.update(t => {
        if (t <= 1) {
          clearInterval(this.timerInterval);
          this.finishQuiz();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  }

  formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  private async simulateProgress() {
    this.loadingProgress.set(0);
    this.loadingMessage.set('جاري قراءة الملفات...');
    await this.updateProgress(30, 1500);
    this.loadingMessage.set('جاري تحليل المحتوى بواسطة الذكاء الاصطناعي...');
    await this.updateProgress(70, 2000);
    this.loadingMessage.set('جاري إنشاء أسئلة الاختبار...');
    await this.updateProgress(100, 1500);
  }

  private updateProgress(target: number, duration: number): Promise<void> {
    return new Promise(resolve => {
      const start = this.loadingProgress();
      const stepTime = 50;
      const steps = duration / stepTime;
      const increment = (target - start) / steps;
      
      const interval = setInterval(() => {
        this.loadingProgress.update(p => p + increment);
        if (this.loadingProgress() >= target) {
          this.loadingProgress.set(target);
          clearInterval(interval);
          resolve();
        }
      }, stepTime);
    });
  }

  selectAnswer(index: number) {
    this.userAnswers.update(answers => {
      answers[this.currentQuestionIndex()] = index;
      return [...answers];
    });
  }

  nextQuestion() {
    if (this.currentQuestionIndex() < this.questions().length - 1) {
      this.currentQuestionIndex.update(i => i + 1);
    }
  }

  finishQuiz() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    
    let correctCount = 0;
    this.questions().forEach((q, i) => { if (q.a === this.userAnswers()[i]) correctCount++; });

    const score = Math.round((correctCount / this.questions().length) * 100);
    this.finalScore.set(score);
    this.ai.quizzesCompleted.update(c => c + 1);
    this.ai.addPerformanceRecord({
      date: new Date().toISOString(),
      score: score,
      type: 'quiz',
      subject: this.activeSubject(),
      grade: this.ai.getGrade(score)
    });

    if (score >= 50) {
      this.xpChange.set(correctCount * 5);
      this.ai.addXP(correctCount * 5);
    } else {
      const incorrectCount = this.questions().length - correctCount;
      this.xpChange.set(-incorrectCount * 2);
      this.ai.addXP(-incorrectCount * 2);
    }

    const attempt: QuizAttempt = {
      id: Date.now().toString(),
      date: Date.now(),
      score: score,
      xpChange: this.xpChange(),
      questions: this.questions(),
      userAnswers: this.userAnswers()
    };
    
    const subjectName = this.activeSubject();
    const existing = this.savedMaterials().find(m => m.name === subjectName);

    if (existing) {
      this.savedMaterials.update(materials =>
        materials.map(m => m.id === existing.id ? { ...m, history: [attempt, ...m.history] } : m)
      );
    } else {
      const newMaterial: SavedMaterial = { id: Date.now().toString(), name: subjectName, history: [attempt] };
      this.savedMaterials.update(materials => [newMaterial, ...materials]);
    }

    this.view.set('results');

    // Trigger notification
    this.ns.show(
      this.quizLanguage() === 'ar' ? 'اكتمل الاختبار' : 'Quiz Completed',
      this.quizLanguage() === 'ar' ? `لقد أنهيت اختبار ${subjectName} بنسبة ${score}%` : `You finished the ${subjectName} quiz with ${score}%`,
      score >= 50 ? 'success' : 'warning',
      'fa-graduation-cap'
    );
  }

  async sendAiHelp(text: string) {
    if (!text.trim() || !this.aiHelpContext()) return;
    this.isAiHelping.set(true);
    const q = this.aiHelpContext()!.q;
    const ua = this.aiHelpContext()!.a !== null ? q.o[this.aiHelpContext()!.a!] : "No answer";
    
    this.aiHelpHistory.update(h => [...h, { role: 'user', text }]);
    
    const prompt = `User is asking for help with a quiz question. 
    Question: "${q.q}"
    Options: ${q.o.join(', ')}
    User's answer: "${ua}"
    Correct answer: "${q.o[q.a]}"
    User's specific query: "${text}"
    
    CRITICAL: Provide a detailed, comprehensive explanation to ensure the student fully understands the concept. 
    Use your full knowledge base to explain the reasoning behind the correct answer and why other options might be incorrect. 
    If the student says they don't understand or asks for more detail, go into depth.
    Respond in ${this.quizLanguage() === 'ar' ? 'Arabic' : 'English'}.`;

    const system = `You are an expert academic tutor. Your goal is to ensure students deeply understand the material. Provide thorough, clear, and encouraging explanations.`;

    try {
      const resp = await this.ai.chat(prompt, system);
      this.aiHelpHistory.update(h => [...h, { role: 'model', text: resp }]);
    } finally {
      this.isAiHelping.set(false);
    }
  }

  reset() {
    this.view.set('home');
    this.questions.set([]);
    this.userAnswers.set([]);
    this.currentQuestionIndex.set(0);
    this.selectedFiles.set([]);
    this.selectedMaterial.set(null);
    this.activeSubject.set('');
  }

  formatDate(timestamp: number) {
    return new Date(timestamp).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' });
  }

  getScoreColor(score: number): string {
    if (score >= 80) return 'text-emerald-400';
    if (score >= 50) return 'text-amber-400';
    return 'text-rose-400';
  }
}
