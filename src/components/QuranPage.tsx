import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Play, Pause, Search, ChevronRight, Book } from 'lucide-react';
import { Surah, Ayah } from '../types';
import { formatArabicNumber } from '../lib/utils';
import { motion } from 'motion/react';
import { db, doc, updateDoc, increment as firestoreIncrement } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';

export const QuranPage = () => {
  const { user } = useAuth();
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [selectedSurah, setSelectedSurah] = useState<Surah | null>(null);
  const [ayahs, setAyahs] = useState<Ayah[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [playingAyah, setPlayingAyah] = useState<number | null>(null);
  const [autoPlay, setAutoPlay] = useState(false);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    fetchSurahs();
  }, []);

  const fetchSurahs = async () => {
    try {
      const res = await axios.get('https://api.alquran.cloud/v1/surah');
      setSurahs(res.data.data);
      setLoading(false);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSurahDetails = async (number: number, startPlaying = false) => {
    setLoading(true);
    setAyahs([]);
    try {
      const [arabicRes, transRes] = await Promise.all([
        axios.get(`https://api.alquran.cloud/v1/surah/${number}`),
        axios.get(`https://api.alquran.cloud/v1/surah/${number}/en.sahih`)
      ]);
      
      if (arabicRes.data.data && transRes.data.data) {
        const combined = arabicRes.data.data.ayahs.map((ayah: any, index: number) => ({
          ...ayah,
          translation: transRes.data.data.ayahs[index].text
        }));
        setAyahs(combined);
        if (startPlaying && combined.length > 0) {
          playAyah(combined[0].number);
        }
      } else {
        throw new Error("Failed to fetch surah content");
      }
    } catch (err) {
      console.error("Quran API error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSurahClick = (surah: Surah) => {
    setSelectedSurah(surah);
    fetchSurahDetails(surah.number);
  };

  const playAyah = async (ayahNumber: number) => {
    if (playingAyah === ayahNumber) {
      audioRef.current?.pause();
      setPlayingAyah(null);
      setAutoPlay(false);
    } else {
      const url = `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${ayahNumber}.mp3`;
      if (audioRef.current) {
        audioRef.current.src = url;
        audioRef.current.play();
        setPlayingAyah(ayahNumber);
        setAutoPlay(true);
        
        // Save progress if user is logged in
        if (user) {
          try {
            const userRef = doc(db, 'users', user.uid);
            await updateDoc(userRef, {
              'stats.versesRead': firestoreIncrement(1),
              'lastActivity': new Date().toISOString()
            });
          } catch (err) {
            console.error('Error saving Quran progress:', err);
          }
        }

        // Scroll to the playing Ayah
        setTimeout(() => {
          const element = document.getElementById(`ayah-${ayahNumber}`);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 100);
      }
    }
  };

  const handleAudioEnd = () => {
    if (!autoPlay || !selectedSurah) return;

    const currentIndex = ayahs.findIndex(a => a.number === playingAyah);
    if (currentIndex < ayahs.length - 1) {
      // Play next Ayah in same Surah
      const nextAyah = ayahs[currentIndex + 1];
      playAyah(nextAyah.number);
    } else {
      // Last Ayah of Surah, go to next Surah
      const nextSurahNumber = selectedSurah.number + 1;
      const nextSurah = surahs.find(s => s.number === nextSurahNumber);
      if (nextSurah) {
        setSelectedSurah(nextSurah);
        fetchSurahDetails(nextSurahNumber, true);
      } else {
        setPlayingAyah(null);
        setAutoPlay(false);
      }
    }
  };

  const filteredSurahs = surahs.filter(s => 
    s.englishName.toLowerCase().includes(search.toLowerCase()) ||
    s.name.includes(search)
  );

  if (loading && !surahs.length) return <div className="p-8 text-center">Loading Quran...</div>;

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto pb-24 md:pb-8">
      <audio ref={audioRef} onEnded={handleAudioEnd} />
      
      {!selectedSurah ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <h1 className="text-3xl font-bold text-emerald-900 dark:text-emerald-100 flex items-center gap-3">
              <Book className="text-emerald-600" />
              The Holy Quran
            </h1>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
              <input
                type="text"
                placeholder="Search Surah..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 pr-4 py-2 bg-white dark:bg-zinc-900 border border-emerald-100 dark:border-emerald-900/30 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 w-full md:w-64"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSurahs.map((surah) => (
              <button
                key={surah.number}
                onClick={() => handleSurahClick(surah)}
                className="flex items-center justify-between p-4 bg-white dark:bg-zinc-900 border border-emerald-100 dark:border-emerald-900/30 rounded-2xl hover:border-emerald-400 transition-all text-left group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg flex items-center justify-center text-emerald-700 dark:text-emerald-400 font-bold">
                    {surah.number}
                  </div>
                  <div>
                    <h3 className="font-bold text-zinc-900 dark:text-zinc-100">{surah.englishName}</h3>
                    <p className="text-xs text-zinc-500">{surah.englishNameTranslation}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-lg font-arabic text-emerald-700 dark:text-emerald-400">{surah.name}</p>
                  <p className="text-[10px] text-zinc-400 uppercase tracking-widest">{surah.numberOfAyahs} Ayahs</p>
                </div>
              </button>
            ))}
          </div>
        </motion.div>
      ) : (
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
          <div className="flex items-center justify-between mb-6">
            <button 
              onClick={() => { setSelectedSurah(null); setAutoPlay(false); setPlayingAyah(null); audioRef.current?.pause(); }}
              className="text-emerald-600 hover:text-emerald-700 flex items-center gap-1 font-medium"
            >
              <ChevronRight className="rotate-180" size={20} />
              Back to Index
            </button>
            {autoPlay && (
              <div className="flex items-center gap-2 text-emerald-600 animate-pulse">
                <div className="w-2 h-2 bg-emerald-600 rounded-full" />
                <span className="text-xs font-bold uppercase tracking-widest">Auto-playing</span>
              </div>
            )}
          </div>

          <div className="bg-emerald-600 rounded-3xl p-8 text-white mb-8 relative overflow-hidden">
            <div className="relative z-10">
              <h2 className="text-4xl font-bold mb-2">{selectedSurah.englishName}</h2>
              <p className="text-emerald-100 opacity-80">{selectedSurah.englishNameTranslation} • {selectedSurah.revelationType}</p>
            </div>
            <div className="absolute right-[-20px] top-[-20px] text-[120px] text-white/10 font-arabic select-none">
              {selectedSurah.name}
            </div>
          </div>

          <div className="space-y-8">
            {ayahs.map((ayah: any) => (
              <div 
                key={ayah.number} 
                id={`ayah-${ayah.number}`}
                className={`p-6 rounded-3xl border transition-all duration-500 ${
                  playingAyah === ayah.number 
                    ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-400 shadow-lg shadow-emerald-100 dark:shadow-none ring-2 ring-emerald-500/20' 
                    : 'bg-white dark:bg-zinc-900 border-emerald-100 dark:border-emerald-900/30'
                }`}
              >
                <div className="flex items-center justify-between mb-6">
                  <div className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs font-bold transition-colors ${
                    playingAyah === ayah.number ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-emerald-200 dark:border-emerald-800 text-emerald-600'
                  }`}>
                    {ayah.numberInSurah}
                  </div>
                  <button 
                    onClick={() => playAyah(ayah.number)}
                    className={`p-2 rounded-full transition-all ${
                      playingAyah === ayah.number 
                        ? 'bg-emerald-600 text-white scale-110' 
                        : 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 hover:bg-emerald-100'
                    }`}
                  >
                    {playingAyah === ayah.number ? <Pause size={20} /> : <Play size={20} />}
                  </button>
                </div>
                <p className={`text-3xl text-right font-arabic leading-loose mb-6 transition-colors ${
                  playingAyah === ayah.number ? 'text-emerald-900 dark:text-emerald-300' : 'dark:text-zinc-100'
                }`}>
                  {ayah.text}
                </p>
                <p className={`leading-relaxed transition-colors ${
                  playingAyah === ayah.number ? 'text-emerald-700 dark:text-emerald-400 font-medium' : 'text-zinc-600 dark:text-zinc-400 italic'
                }`}>
                  {ayah.translation}
                </p>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
};
