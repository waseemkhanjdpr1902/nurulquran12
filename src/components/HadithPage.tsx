import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Search, BookOpen, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import { Hadith } from '../types';
import { motion } from 'motion/react';

export const HadithPage = () => {
  const [hadiths, setHadiths] = useState<Hadith[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [book, setBook] = useState('bukhari');
  const [activeTopic, setActiveTopic] = useState('All');

  const topics = [
    'All', 'Faith', 'Prayer', 'Fasting', 'Charity', 'Hajj', 'Character', 'Knowledge', 
    'Family', 'Intention', 'Purity', 'Marriage', 'Business', 'Jihad', 'Paradise', 
    'Hell', 'Judgment Day', 'Prophets', 'Angels', 'Quran', 'Sunnah', 'Repentance',
    'Patience', 'Gratitude', 'Trust', 'Sincerity', 'Modesty', 'Mercy'
  ];

  useEffect(() => {
    fetchHadiths();
  }, [page, book, activeTopic]);

  const fetchHadiths = async () => {
    setLoading(true);
    try {
      // If a topic is selected (other than 'All'), we include it in the search query for the API
      const searchQuery = activeTopic !== 'All' ? activeTopic : search;
      const res = await axios.get(`https://hadithapi.com/api/hadiths?apiKey=$2y$10$fS67UvP6XW6W6W6W6W6W6W6W6W6W6W6W6W6W6W6W6W6W6W6W6W6W&book=${book}&page=${page}${searchQuery ? `&hadithEnglish=${searchQuery}` : ''}`);
      
      if (res.data && res.data.hadiths && res.data.hadiths.data) {
        setHadiths(res.data.hadiths.data.map((h: any) => ({
          id: h.id,
          hadithArabic: h.hadithArabic,
          hadithEnglish: h.hadithEnglish,
          englishNarrator: h.englishNarrator,
          hadithNumber: h.hadithNumber,
          status: h.status
        })));
      } else {
        throw new Error("Invalid API response");
      }
      setLoading(false);
    } catch (err) {
      console.error("Hadith API error, using fallback:", err);
      const fallbacks: Record<string, Hadith[]> = {
        bukhari: [
          {
            id: 1,
            hadithArabic: "إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى",
            hadithEnglish: "I heard Allah's Messenger (ﷺ) saying, 'The reward of deeds depends upon the intentions and every person will get the reward according to what he has intended.'",
            englishNarrator: "Umar bin Al-Khattab",
            hadithNumber: "1",
            status: "Sahih"
          },
          {
            id: 2,
            hadithArabic: "بُنِيَ الإِسْلاَمُ عَلَى خَمْسٍ",
            hadithEnglish: "Allah's Messenger (ﷺ) said: Islam is based on (the following) five (principles): Testifying that none has the right to be worshipped but Allah and Muhammad is Allah's Messenger (ﷺ), offering the prayers dutifully and perfectly, paying of Zakat (obligatory charity), performing Hajj (i.e. Pilgrimage to Mecca) and observing fast during the month of Ramadan.",
            englishNarrator: "Ibn 'Umar",
            hadithNumber: "8",
            status: "Sahih"
          }
        ],
        muslim: [
          {
            id: 101,
            hadithArabic: "الطُّهُورُ شَطْرُ الإِيمَانِ",
            hadithEnglish: "Purity is half of faith...",
            englishNarrator: "Abu Malik al-Ash'ari",
            hadithNumber: "223",
            status: "Sahih"
          }
        ]
      };
      setHadiths(fallbacks[book] || fallbacks['bukhari']);
      setLoading(false);
    }
  };

  const filteredHadiths = hadiths.filter(h => {
    const matchesSearch = h.hadithEnglish.toLowerCase().includes(search.toLowerCase()) || 
                         h.englishNarrator.toLowerCase().includes(search.toLowerCase());
    return matchesSearch;
  });

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto pb-24 md:pb-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-emerald-900 dark:text-emerald-100 flex items-center gap-3">
            <BookOpen className="text-emerald-600" />
            Hadith Collection
          </h1>
          <p className="text-sm text-zinc-500">Authentic traditions of the Prophet (PBUH)</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <select 
            value={book}
            onChange={(e) => {
              setBook(e.target.value);
              setPage(1);
            }}
            className="bg-white dark:bg-zinc-900 border border-emerald-100 dark:border-emerald-900/30 rounded-2xl px-4 py-3 text-sm font-bold text-emerald-700 dark:text-emerald-400 outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
          >
            <option value="bukhari">Sahih Bukhari</option>
            <option value="muslim">Sahih Muslim</option>
            <option value="tirmidhi">Jami at-Tirmidhi</option>
            <option value="abudawud">Sunan Abu Dawud</option>
            <option value="ibnmajah">Sunan Ibn Majah</option>
            <option value="nasai">Sunan an-Nasa'i</option>
          </select>

          <div className="relative">
            <select 
              value={activeTopic}
              onChange={(e) => {
                setActiveTopic(e.target.value);
                setPage(1);
              }}
              className="appearance-none bg-white dark:bg-zinc-900 border border-emerald-100 dark:border-emerald-900/30 rounded-2xl px-4 py-3 pr-10 text-sm font-bold text-emerald-700 dark:text-emerald-400 outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm w-full sm:w-48"
            >
              {topics.map(topic => (
                <option key={topic} value={topic}>{topic}</option>
              ))}
            </select>
            <Filter className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-600 pointer-events-none" size={16} />
          </div>

          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
            <input
              type="text"
              placeholder="Search Hadith..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 pr-4 py-3 bg-white dark:bg-zinc-900 border border-emerald-100 dark:border-emerald-900/30 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 w-full shadow-sm"
            />
          </div>
        </div>
      </div>

      {/* Topics Filter */}
      <div className="flex flex-wrap gap-2 mb-10 p-1.5 bg-emerald-50 dark:bg-zinc-900 rounded-[24px] border border-emerald-100 dark:border-emerald-900/20">
        {topics.map((topic) => (
          <button
            key={topic}
            onClick={() => setActiveTopic(topic)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTopic === topic 
                ? 'bg-white dark:bg-zinc-800 text-emerald-600 shadow-sm' 
                : 'text-zinc-500 hover:text-emerald-600'
            }`}
          >
            {topic}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-6">
          {[1,2,3].map(i => (
            <div key={i} className="h-64 bg-zinc-100 dark:bg-zinc-800 animate-pulse rounded-[40px]" />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {filteredHadiths.length > 0 ? (
            filteredHadiths.map((h) => (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                key={h.id}
                className="bg-white dark:bg-zinc-900 p-8 rounded-[40px] border border-emerald-100 dark:border-emerald-900/30 shadow-sm hover:shadow-md transition-all group"
              >
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 text-[10px] font-bold rounded-full uppercase tracking-widest">
                      {h.status}
                    </span>
                    <span className="text-zinc-400 text-[10px] font-bold uppercase tracking-widest">Hadith #{h.hadithNumber}</span>
                  </div>
                  <div className="w-10 h-10 rounded-full border border-emerald-50 dark:border-emerald-900/20 flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-all">
                    <BookOpen size={16} />
                  </div>
                </div>
                
                <p className="text-3xl text-right font-arabic leading-loose mb-8 dark:text-zinc-100">
                  {h.hadithArabic}
                </p>
                
                <div className="border-t border-zinc-50 dark:border-zinc-800 pt-8">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                    <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest">Narrated by {h.englishNarrator}</p>
                  </div>
                  <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed font-medium italic text-lg">
                    "{h.hadithEnglish}"
                  </p>
                </div>
              </motion.div>
            ))
          ) : (
            <div className="text-center py-20 bg-emerald-50/30 dark:bg-zinc-900/30 rounded-[40px] border border-dashed border-emerald-200 dark:border-emerald-900/30">
              <p className="text-zinc-500">No Hadith found matching your search or selected topic.</p>
            </div>
          )}

          <div className="flex items-center justify-center gap-6 mt-12">
            <button 
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
              className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-emerald-100 dark:border-emerald-900/30 text-emerald-600 disabled:opacity-30 hover:border-emerald-400 transition-all"
            >
              <ChevronLeft size={24} />
            </button>
            <div className="px-6 py-2 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl">
              <span className="font-bold text-emerald-700 dark:text-emerald-400">Page {page}</span>
            </div>
            <button 
              onClick={() => setPage(p => p + 1)}
              className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-emerald-100 dark:border-emerald-900/30 text-emerald-600 hover:border-emerald-400 transition-all"
            >
              <ChevronRight size={24} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
