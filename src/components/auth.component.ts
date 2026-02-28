
import { Component, output, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';

@Component({
  selector: 'app-auth',
  imports: [CommonModule],
  template: `
    <div class="min-h-screen flex items-center justify-center p-6 bg-slate-950 relative overflow-hidden">
      <!-- Animated Background Circles -->
      <div class="absolute inset-0 z-0">
        <div class="absolute top-1/4 left-1/4 w-[50rem] h-[50rem] bg-indigo-600/10 rounded-full blur-[150px] animate-pulse"></div>
        <div class="absolute bottom-1/4 right-1/4 w-[50rem] h-[50rem] bg-purple-600/10 rounded-full blur-[150px] animate-pulse delay-700"></div>
      </div>

      <div class="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-2 gap-0 glass rounded-[4rem] border border-white/5 shadow-3xl overflow-hidden relative z-10 animate-in zoom-in duration-700">
        
        <!-- Left: Platform Showcase (The Powerful Side) -->
        <div class="hidden lg:flex flex-col justify-center p-24 bg-gradient-to-br from-indigo-600/20 to-slate-900 border-e border-white/5 relative overflow-hidden">
          <div class="relative z-10 space-y-12 text-right">
            <div class="w-24 h-24 bg-indigo-600 rounded-[2rem] flex items-center justify-center text-white text-5xl font-black shadow-2xl mb-12">S</div>
            <h2 class="text-6xl font-black text-white leading-tight tracking-tighter">بوابة <br><span class="text-indigo-400">السيادة التقنية</span></h2>
            <p class="text-slate-400 text-2xl leading-relaxed font-bold">انضم إلى مجتمع يضم أكثر من 800 ألف باحث يستخدمون أقوى تقنيات الذكاء الاصطناعي في العالم.</p>
            
            <div class="space-y-10 pt-16">
              @for (point of infoPoints; track point.label) {
                <div class="flex items-center gap-6 justify-end group">
                  <span class="text-lg font-black text-slate-300 group-hover:text-white transition">{{ point.label }}</span>
                  <div class="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center text-2xl shadow-xl border border-white/10 group-hover:scale-110 transition" [class.text-indigo-400]="point.color === 'indigo'" [class.text-emerald-400]="point.color === 'emerald'" [class.text-amber-400]="point.color === 'amber'">
                    <i [class]="point.icon"></i>
                  </div>
                </div>
              }
            </div>
          </div>
          <i class="fa-solid fa-atom absolute -left-20 -bottom-20 text-[30rem] opacity-5 rotate-12"></i>
        </div>

        <!-- Right: Auth Form (The Minimal Side) -->
        <div class="p-16 md:p-24 flex flex-col justify-center bg-slate-900/40 backdrop-blur-3xl">
          <div class="text-center mb-16">
            <h3 class="text-5xl font-black text-white mb-4 tracking-tighter">{{ isLogin() ? 'تسجيل الدخول' : 'انضم إلينا الآن' }}</h3>
            <p class="text-slate-500 text-xl font-bold">{{ isLogin() ? 'أهلاً بك مجدداً في نظامك الذكي' : 'ابدأ رحلتك المجانية اليوم' }}</p>
          </div>

          <div class="space-y-8 text-right">
            @if (!isLogin()) {
              <div class="animate-in slide-in-from-top-10 duration-500">
                <label class="block text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] mb-4 mr-4">الاسم الكامل</label>
                <input type="text" class="w-full p-6 rounded-[1.8rem] bg-slate-950 text-white border border-white/5 focus:ring-4 ring-indigo-600/20 outline-none transition text-xl font-bold" placeholder="أحمد العتيبي">
              </div>
            }
            
            <div>
              <label class="block text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] mb-4 mr-4">البريد الإلكتروني</label>
              <input type="email" class="w-full p-6 rounded-[1.8rem] bg-slate-950 text-white border border-white/5 focus:ring-4 ring-indigo-600/20 outline-none transition text-xl font-bold" placeholder="name@domain.com">
            </div>

            <div>
              <div class="flex justify-between items-center mb-4 px-4">
                 <button class="text-[10px] font-black text-indigo-400 uppercase tracking-widest hover:underline">نسيت كلمة المرور؟</button>
                 <label class="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em]">كلمة المرور</label>
              </div>
              <input type="password" class="w-full p-6 rounded-[1.8rem] bg-slate-950 text-white border border-white/5 focus:ring-4 ring-indigo-600/20 outline-none transition text-xl font-bold" placeholder="••••••••">
            </div>

            <button (click)="submit()" class="w-full bg-indigo-600 text-white py-8 rounded-[2rem] font-black text-2xl hover:scale-105 active:scale-95 transition shadow-[0_30px_60px_rgba(79,70,229,0.3)] mt-8">
              {{ isLogin() ? 'دخول آمن' : 'إنشاء حسابي' }}
            </button>

            <div class="relative py-10 flex items-center justify-center">
              <div class="absolute inset-x-0 h-px bg-white/5"></div>
              <span class="relative bg-slate-900 px-6 text-[10px] font-black text-slate-600 uppercase tracking-[0.5em]">أو الدخول عبر</span>
            </div>

            <div class="grid grid-cols-2 gap-6">
              <button (click)="loginWithGoogle()" class="flex items-center justify-center gap-4 p-5 rounded-2xl glass border border-white/5 hover:bg-white/5 transition font-black text-xs text-white uppercase tracking-widest">
                <img src="https://www.google.com/favicon.ico" class="w-4 h-4"> Google
              </button>
              <button (click)="loginWithApple()" class="flex items-center justify-center gap-4 p-5 rounded-2xl glass border border-white/5 hover:bg-white/5 transition font-black text-xs text-white uppercase tracking-widest">
                <i class="fa-brands fa-apple text-xl"></i> Apple
              </button>
            </div>
          </div>

          <p class="mt-20 text-center text-slate-400 text-lg font-bold">
            {{ isLogin() ? 'ليس لديك حساب؟' : 'لديك حساب بالفعل؟' }}
            <button (click)="isLogin.set(!isLogin())" class="text-indigo-400 hover:underline mr-3">{{ isLogin() ? 'سجل الآن' : 'سجل دخولك' }}</button>
          </p>
        </div>
      </div>
    </div>
  `,
  styles: [`:host { display: block; } .shadow-3xl { box-shadow: 0 80px 160px rgba(0,0,0,0.7); }`]
})
export class AuthComponent {
  auth = inject(AuthService);
  ns = inject(NotificationService);
  authSuccess = output<void>();
  isLogin = signal(true);

  infoPoints = [
    { label: 'محادثات ذكية مستمرة ومؤرشفة', icon: 'fa-solid fa-brain', color: 'indigo' },
    { label: 'نظام حفظ تلقائي للجلسات التعليمية', icon: 'fa-solid fa-cloud-arrow-up', color: 'emerald' },
    { label: 'أدوات بحث أكاديمي دقيقة وموثقة', icon: 'fa-solid fa-microscope', color: 'amber' }
  ];

  async loginWithGoogle() {
    try {
      await this.auth.loginWithGoogle();
      this.ns.show('تم تسجيل الدخول', 'مرحباً بك مجدداً عبر جوجل', 'success', 'fa-check-circle');
      this.authSuccess.emit();
    } catch (err) {
      console.error(err);
      this.ns.show('خطأ في الدخول', 'فشل تسجيل الدخول عبر جوجل', 'error', 'fa-circle-exclamation');
    }
  }

  async loginWithApple() {
    try {
      await this.auth.loginWithApple();
      this.ns.show('تم تسجيل الدخول', 'مرحباً بك مجدداً عبر أبل', 'success', 'fa-check-circle');
      this.authSuccess.emit();
    } catch (err) {
      console.error(err);
      this.ns.show('خطأ في الدخول', 'فشل تسجيل الدخول عبر أبل', 'error', 'fa-circle-exclamation');
    }
  }

  submit() {
    // For demo purposes, we still allow email login to proceed
    this.ns.show('تم تسجيل الدخول', 'مرحباً بك في نظامك الذكي', 'success', 'fa-check-circle');
    this.authSuccess.emit();
  }
}
