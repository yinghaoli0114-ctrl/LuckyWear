/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, 
  User, 
  Sparkles, 
  Shirt, 
  ChevronRight, 
  Loader2, 
  RefreshCw,
  Info,
  ArrowLeft
} from 'lucide-react';
import { PhotoUpload } from './components/PhotoUpload';
import { FortuneCard } from './components/FortuneCard';
import { calculateBazi, getDailyFortune, BaziInfo } from './lib/bazi';
import { analyzeUserPhoto, getFortuneAndOutfitAdvice, generateOutfitCollage, BodyAnalysis, FortuneAdvice } from './lib/gemini';
import { cn } from './lib/utils';

type Step = 'onboarding' | 'photo' | 'style' | 'dashboard' | 'generating';

interface UserProfile {
  name: string;
  birthDate: string;
  birthHour?: number;
  photo?: string;
  bazi?: BaziInfo;
  body?: BodyAnalysis;
  preferredStyle?: string;
}

export default function App() {
  const [step, setStep] = useState<Step>('onboarding');
  const [profile, setProfile] = useState<UserProfile>({
    name: '',
    birthDate: '',
  });
  const [fortune, setFortune] = useState<FortuneAdvice | null>(null);
  const [collageImage, setCollageImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const styles = [
    { name: '辣妹风 / Hot Girl', seed: 'y2k-fashion' },
    { name: '美式复古 / American Retro', seed: 'vintage-varsity' },
    { name: '静奢风 / Quiet Luxury', seed: 'minimalist-chic' },
    { name: '新中式 / New Chinese', seed: 'modern-qipao' },
    { name: '多巴胺 / Dopamine', seed: 'vibrant-outfit' }
  ];

  // Load profile from local storage
  useEffect(() => {
    const saved = localStorage.getItem('luckywear_profile');
    if (saved) {
      const parsed = JSON.parse(saved);
      setProfile(parsed);
      if (parsed.photo && parsed.bazi && parsed.preferredStyle) {
        setStep('dashboard');
        fetchFortune(parsed);
      }
    }
  }, []);

  const fetchFortune = async (p: UserProfile) => {
    if (!p.bazi || !p.body || !p.preferredStyle) return;
    setLoading(true);
    try {
      const daily = getDailyFortune(new Date(), p.bazi);
      const advice = await getFortuneAndOutfitAdvice(p.bazi, daily, p.body, p.preferredStyle);
      setFortune(advice);
    } catch (err: any) {
      console.error(err);
      if (err.message?.includes("quota") || err.message?.includes("429")) {
        setError('API 调用次数超限，请稍后再试 / Quota exceeded, please try again later');
      } else {
        setError('获取运势失败，请稍后重试 / Failed to get fortune, please try again later');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOnboarding = () => {
    if (!profile.name || !profile.birthDate) return;
    const bazi = calculateBazi(new Date(profile.birthDate), profile.birthHour);
    const newProfile = { ...profile, bazi };
    setProfile(newProfile);
    setStep('photo');
  };

  const handlePhotoUpload = async (base64: string) => {
    setLoading(true);
    setError(null);
    try {
      const body = await analyzeUserPhoto(base64);
      const newProfile = { ...profile, photo: base64, body };
      setProfile(newProfile);
      setStep('style');
    } catch (err: any) {
      console.error(err);
      if (err.message?.includes("quota") || err.message?.includes("429")) {
        setError('API 调用次数超限，请稍后再试 / Quota exceeded, please try again later');
      } else {
        setError('分析照片失败，请确保照片清晰 / Analysis failed, please ensure photo is clear');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStyleSelect = (style: string) => {
    const newProfile = { ...profile, preferredStyle: style };
    setProfile(newProfile);
    try {
      localStorage.setItem('luckywear_profile', JSON.stringify(newProfile));
    } catch (e) {
      console.warn('LocalStorage quota exceeded, profile not saved locally.');
    }
    setStep('dashboard');
    fetchFortune(newProfile);
  };

  const handleGenerateCollage = async () => {
    if (!fortune || !profile.preferredStyle) return;
    setStep('generating');
    setLoading(true);
    setError(null);
    try {
      const img = await generateOutfitCollage(fortune, profile.preferredStyle);
      setCollageImage(img);
    } catch (err: any) {
      console.error(err);
      if (err.message?.includes("quota") || err.message?.includes("429")) {
        setError('API 调用次数超限，请稍后再试 / Quota exceeded, please try again later');
      } else {
        setError('生成拼贴图失败，请重试 / Failed to generate collage, please try again');
      }
      // Don't immediately switch back to dashboard if we want to show the error
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    localStorage.removeItem('luckywear_profile');
    setProfile({ name: '', birthDate: '' });
    setStep('onboarding');
    setFortune(null);
    setCollageImage(null);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans antialiased selection:bg-white selection:text-black">
      {/* Background Decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] right-[-10%] w-[600px] h-[600px] bg-white/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-20%] left-[-10%] w-[600px] h-[600px] bg-white/5 rounded-full blur-[120px]" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto flex flex-col min-h-screen">
        {/* Header */}
        <header className="p-8 md:p-12 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white text-black rounded-full flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="magazine-title text-4xl tracking-tight">LuckyWear</div>
          </div>
          {step !== 'onboarding' && (
            <button onClick={reset} className="text-white/40 hover:text-white transition-colors flex items-center gap-2 text-xs uppercase tracking-widest font-bold">
              <RefreshCw className="w-4 h-4" /> 重置 / Reset
            </button>
          )}
        </header>

        <main className="flex-1 px-8 md:px-12 pb-24">
          <AnimatePresence mode="wait">
            {step === 'onboarding' && (
              <motion.div
                key="onboarding"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -30 }}
                className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center pt-8"
              >
                <div className="space-y-12">
                  <div className="space-y-4">
                    <h2 className="magazine-title text-[12vw] lg:text-[8vw] leading-[0.8]">
                      DESTINY<br />
                      <span className="italic font-serif font-light text-white/40 lowercase">meets</span><br />
                      STYLE
                    </h2>
                    <p className="text-white/40 text-lg max-w-md font-serif italic">
                      结合古老智慧与现代 AI，为您定制每日完美美学。<br/>
                      Combining ancient wisdom with modern AI to curate your perfect daily aesthetic.
                    </p>
                  </div>

                  <div className="space-y-8 max-w-md">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/30 ml-1">姓名 / Identity</label>
                      <input
                        type="text"
                        value={profile.name}
                        onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                        placeholder="NAME"
                        className="w-full bg-transparent border-b-2 border-white/10 py-4 text-2xl font-serif focus:outline-none focus:border-white transition-all placeholder:text-white/10"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/30 ml-1">生日 / Birth Date</label>
                        <input
                          type="date"
                          value={profile.birthDate}
                          onChange={(e) => setProfile({ ...profile, birthDate: e.target.value })}
                          className="w-full bg-transparent border-b-2 border-white/10 py-4 text-xl font-serif focus:outline-none focus:border-white transition-all invert brightness-200"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/30 ml-1">时辰 / Hour</label>
                        <select
                          value={profile.birthHour}
                          onChange={(e) => setProfile({ ...profile, birthHour: parseInt(e.target.value) })}
                          className="w-full bg-transparent border-b-2 border-white/10 py-4 text-xl font-serif focus:outline-none focus:border-white transition-all appearance-none"
                        >
                          <option value="" className="bg-black">未知 / UNKNOWN</option>
                          {Array.from({ length: 24 }).map((_, i) => (
                            <option key={i} value={i} className="bg-black">{i}:00</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={handleOnboarding}
                    disabled={!profile.name || !profile.birthDate}
                    className="group relative inline-flex items-center gap-4 px-12 py-6 bg-white text-black font-bold uppercase tracking-[0.2em] hover:bg-white/90 transition-all disabled:opacity-20"
                  >
                    开启旅程 / Begin Journey
                    <ChevronRight className="w-5 h-5 group-hover:translate-x-2 transition-transform" />
                  </button>
                </div>

                <div className="hidden lg:block relative">
                  <div className="aspect-[3/4] bg-white/5 rounded-[40px] overflow-hidden skew-container">
                    <img 
                      src="https://picsum.photos/seed/fashion1/800/1200" 
                      alt="Fashion" 
                      className="w-full h-full object-cover grayscale opacity-50 unskew-content scale-125"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="absolute -bottom-12 -left-12 magazine-title text-[10vw] text-white/10 pointer-events-none">
                    VOGUE
                  </div>
                </div>
              </motion.div>
            )}

            {step === 'photo' && (
              <motion.div
                key="photo"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                className="max-w-2xl mx-auto pt-12 space-y-12 text-center"
              >
                <div className="space-y-4">
                  <button onClick={() => setStep('onboarding')} className="text-white/30 hover:text-white transition-colors text-[10px] font-bold uppercase tracking-[0.3em] flex items-center gap-2 mx-auto">
                    <ArrowLeft className="w-3 h-3" /> 返回 / Back to Identity
                  </button>
                  <h2 className="magazine-title text-6xl lg:text-8xl">VISUAL ID</h2>
                  <p className="text-white/40 font-serif italic text-lg">
                    一张清晰的面部照片，让 AI 破译您的五行气质。<br/>
                    A clear face photo allows our AI to decode your elemental essence.
                  </p>
                </div>

                <PhotoUpload onUpload={handlePhotoUpload} currentPhoto={profile.photo} />

                {loading && (
                  <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                    <p className="text-white/40 text-[10px] font-bold uppercase tracking-[0.3em] animate-pulse">破译中 / Decoding Essence...</p>
                  </div>
                )}

                {error && (
                  <div className="bg-white/5 border border-white/10 p-6 rounded-2xl text-white/60 text-sm font-serif italic">
                    {error}
                  </div>
                )}
              </motion.div>
            )}

            {step === 'style' && (
              <motion.div
                key="style"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-4xl mx-auto pt-12 space-y-12"
              >
                <div className="text-center space-y-4">
                  <h2 className="magazine-title text-6xl lg:text-8xl">STYLE PREFERENCE</h2>
                  <p className="text-white/40 font-serif italic text-lg">
                    选择您今日想尝试的风格倾向。<br/>
                    Select your style preference for today.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {styles.map((s, i) => (
                    <button
                      key={s.name}
                      onClick={() => handleStyleSelect(s.name)}
                      className="group relative aspect-square bg-white/5 border border-white/10 rounded-[32px] overflow-hidden hover:border-white transition-all"
                    >
                      <img 
                        src={`https://picsum.photos/seed/${s.seed}/600/600`} 
                        alt={s.name} 
                        className="w-full h-full object-cover opacity-30 group-hover:opacity-60 transition-opacity"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                        <span className="magazine-title text-2xl mb-2">{s.name.split('/')[1].trim()}</span>
                        <span className="font-serif italic text-white/60">{s.name.split('/')[0].trim()}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 'dashboard' && fortune && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-12 pt-4"
              >
                <div className="lg:col-span-7 space-y-12">
                  <div className="flex items-end justify-between border-b border-white/10 pb-8">
                    <div className="space-y-2">
                      <p className="text-white/30 text-[10px] font-bold uppercase tracking-[0.3em]">今日灵感 / Current Muse</p>
                      <h2 className="magazine-title text-5xl">{profile.name}</h2>
                    </div>
                    <div className="text-right">
                      <p className="text-white/30 text-[10px] font-bold uppercase tracking-[0.3em]">每日刊号 / Daily Edition</p>
                      <p className="font-serif italic text-xl">{new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
                    </div>
                  </div>

                  <FortuneCard 
                    score={fortune.fortuneScore}
                    summary={fortune.summary}
                    colors={fortune.luckyColors}
                    accessories={fortune.luckyAccessories}
                  />

                  <div className="space-y-8">
                    <div className="flex items-center gap-4">
                      <div className="h-px flex-1 bg-white/10" />
                      <h3 className="magazine-title text-2xl text-white/40">穿搭配置 / Style Configuration</h3>
                      <div className="h-px flex-1 bg-white/10" />
                    </div>

                    <div className="space-y-6">
                      <label className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/30">当前风格 / Current Aesthetic</label>
                      <div className="py-4 border-b border-white/20 flex items-center justify-between">
                        <p className="font-serif italic text-2xl">{profile.preferredStyle}</p>
                        <button onClick={() => setStep('style')} className="text-[10px] font-bold uppercase tracking-widest text-white/40 hover:text-white">
                          更改 / Change
                        </button>
                      </div>
                    </div>

                    <button
                      onClick={handleGenerateCollage}
                      className="w-full bg-white text-black py-8 magazine-title text-3xl hover:bg-white/90 transition-all shadow-[0_0_50px_rgba(255,255,255,0.1)]"
                    >
                      生成拼贴海报 / Generate Collage
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-8">
                  <div className="sticky top-12">
                    <div className="aspect-[3/4] bg-white/5 rounded-[40px] overflow-hidden border border-white/10 relative group">
                      <img src={profile.photo} alt="Muse" className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-700" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                      <div className="absolute bottom-8 left-8 right-8 space-y-2">
                        <p className="text-white/40 text-[10px] font-bold uppercase tracking-[0.3em]">分析 / Analysis</p>
                        <p className="font-serif italic text-xl text-white/80">{profile.body?.description}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 'generating' && (
              <motion.div
                key="generating"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center min-h-[70vh] space-y-12 text-center"
              >
                {loading ? (
                  <div className="space-y-12">
                    <div className="relative w-48 h-48 mx-auto">
                      <div className="absolute inset-0 border-2 border-white/10 rounded-full" />
                      <div className="absolute inset-0 border-2 border-white rounded-full border-t-transparent animate-spin" />
                      <div className="absolute inset-4 border border-white/5 rounded-full animate-pulse" />
                    </div>
                    <div className="space-y-4">
                      <h3 className="magazine-title text-5xl">构思愿景 / Crafting Vision</h3>
                      <p className="text-white/40 font-serif italic text-xl max-w-sm mx-auto">
                        正在融合您的星象运势与时尚美学...<br/>
                        Merging your celestial alignment with high-fashion aesthetics...
                      </p>
                    </div>
                  </div>
                ) : error ? (
                  <div className="space-y-8 max-w-md mx-auto">
                    <div className="bg-white/5 border border-white/10 p-8 rounded-[32px] space-y-4">
                      <h3 className="magazine-title text-4xl text-white/80">生成失败 / FAILED</h3>
                      <p className="text-white/40 font-serif italic">{error}</p>
                    </div>
                    <button
                      onClick={handleGenerateCollage}
                      className="w-full bg-white text-black py-6 uppercase tracking-[0.2em] font-bold text-xs hover:bg-white/90 transition-all"
                    >
                      重试 / Try Again
                    </button>
                    <button
                      onClick={() => setStep('dashboard')}
                      className="w-full bg-white/5 border border-white/10 text-white py-6 uppercase tracking-[0.2em] font-bold text-xs hover:bg-white/10 transition-all"
                    >
                      返回 / Back
                    </button>
                  </div>
                ) : collageImage ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="max-w-4xl mx-auto w-full grid grid-cols-1 md:grid-cols-2 gap-12 items-center"
                  >
                    <div className="relative aspect-[3/4] rounded-[40px] overflow-hidden shadow-[0_0_100px_rgba(255,255,255,0.1)] border border-white/20">
                      <img src={collageImage} alt="Editorial Collage" className="w-full h-full object-cover" />
                      <div className="absolute top-8 left-8 magazine-title text-4xl text-white mix-blend-difference">
                        LUCKYWEAR
                      </div>
                    </div>
                    
                    <div className="text-left space-y-12">
                      <div className="space-y-6">
                        <h3 className="magazine-title text-6xl leading-[0.9]">揭晓 / THE<br />REVEAL</h3>
                        <div className="h-px w-24 bg-white" />
                        
                        <div className="space-y-4">
                          <p className="text-white/80 font-serif italic text-2xl leading-relaxed">
                            {fortune.outfitStrategy.split('/')[0].trim()}
                          </p>
                          <p className="text-white/40 text-sm font-sans uppercase tracking-wider">
                            {fortune.outfitStrategy.split('/')[1]?.trim()}
                          </p>
                        </div>

                        <div className="bg-white/5 border border-white/10 p-6 rounded-2xl space-y-3">
                          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">玄学解读 / Metaphysical Insight</p>
                          <p className="text-white/60 font-serif italic text-lg">
                            {fortune.metaphysicalReason.split('/')[0].trim()}
                          </p>
                          <p className="text-white/30 text-xs italic">
                            {fortune.metaphysicalReason.split('/')[1]?.trim()}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-4">
                        <button
                          onClick={() => setStep('dashboard')}
                          className="flex-1 bg-white/5 border border-white/10 text-white py-6 uppercase tracking-[0.2em] font-bold text-xs hover:bg-white/10 transition-all"
                        >
                          返回 / Back to Muse
                        </button>
                        <button
                          onClick={handleGenerateCollage}
                          className="flex-1 bg-white text-black py-6 uppercase tracking-[0.2em] font-bold text-xs hover:bg-white/90 transition-all"
                        >
                          重新构思 / Re-Imagine
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ) : null}
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
