"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Film,
  ListVideo,
  Pause,
  Play,
  Repeat,
  Volume2,
  VolumeX,
} from "lucide-react";

export interface IntroVideoItem {
  id: string;
  order: number;
  partLabel: string;
  title: string;
  subtitle: string;
  badge: string;
  languageTag: string;
  src: string;
}

export const INTRO_VIDEOS: IntroVideoItem[] = [
  {
    id: "intro-promo",
    order: 1,
    partLabel: "Video 1 of 5",
    title: "Welcome to MyPrepMaster",
    subtitle:
      "Meet Maharashtra's structured preparation workspace for MPSC Group B & Group C aspirants.",
    badge: "Platform Intro",
    languageTag: "English • Overview",
    src: "/video/MyPrepMaster_promotional_video_s%E2%80%A6_51a4522c_1080p.mp4",
  },
  {
    id: "intro-platform",
    order: 2,
    partLabel: "Video 2 of 5",
    title: "Complete Exam Preparation Walkthrough",
    subtitle:
      "Explore how syllabus mastery tracking, Prelims + Mains structure, and practice analytics fit together.",
    badge: "Platform Tour",
    languageTag: "English",
    src: "/video/Exam_preparation_platform_video_%E2%80%A6_e2e5562c_1080p.mp4",
  },
  {
    id: "intro-study-plan-mr",
    order: 3,
    partLabel: "Video 3 of 5",
    title: "MyPrepMaster अभ्यास प्लॅन तयार करणे",
    subtitle:
      "Build your realistic 24-hour weekly routine and preview five tailored MPSC study plans.",
    badge: "Study Plan",
    languageTag: "मराठी",
    src: "/video/MyPrepMaster_%E0%A4%85%E0%A4%AD%E0%A5%8D%E0%A4%AF%E0%A4%BE%E0%A4%B8_%E0%A4%AA%E0%A5%8D%E0%A4%B2%E0%A5%85%E0%A4%A8_%E0%A4%A4%E0%A4%AF%E0%A4%BE%E0%A4%B0_%E0%A4%95%E0%A4%B0%E0%A4%A3%E0%A5%87_84fff981_1080p.mp4",
  },
  {
    id: "intro-student-app",
    order: 4,
    partLabel: "Video 4 of 5",
    title: "Daily Study Routine, Notes & Practice",
    subtitle:
      "Follow daily chapter checklists, study timer sessions, and targeted topic MCQ quizzes cleanly.",
    badge: "Daily Workflow",
    languageTag: "English",
    src: "/video/Student_studying_with_learning_app_40f82e66_1080p.mp4",
  },
  {
    id: "intro-aspirant-mr",
    order: 5,
    partLabel: "Video 5 of 5",
    title: "विद्यार्थी MPSC ची तयारी करत आहे",
    subtitle:
      "Stay consistent from your first Prelims study chapter through revision, mock tests, and Mains readiness.",
    badge: "Aspirant Story",
    languageTag: "मराठी",
    src: "/video/%E0%A4%B5%E0%A4%BF%E0%A4%A6%E0%A5%8D%E0%A4%AF%E0%A4%BE%E0%A4%B0%E0%A5%8D%E0%A4%A5%E0%A5%80_MPSC_%E0%A4%9A%E0%A5%80_%E0%A4%A4%E0%A4%AF%E0%A4%BE%E0%A4%B0%E0%A5%80_%E0%A4%95%E0%A4%B0%E0%A4%A4_3407c839_1080p.mp4",
  },
];

export function IntroVideosShowcase() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [loopPlaylist, setLoopPlaylist] = useState(false);
  const [muted, setMuted] = useState(false);
  const [watchedIndices, setWatchedIndices] = useState<number[]>([]);
  const [seriesComplete, setSeriesComplete] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const autoStartNextRef = useRef(false);

  const activeVideo = INTRO_VIDEOS[activeIdx] ?? INTRO_VIDEOS[0];

  useEffect(() => {
    if (!autoStartNextRef.current) return;
    autoStartNextRef.current = false;
    const vid = videoRef.current;
    if (!vid) return;
    vid.currentTime = 0;
    vid.play().catch(() => {
      setIsPlaying(false);
    });
  }, [activeIdx]);

  function markWatched(index: number) {
    setWatchedIndices((prev) => (prev.includes(index) ? prev : [...prev, index]));
  }

  function selectVideo(index: number, startPlaying = true) {
    setSeriesComplete(false);
    if (index === activeIdx) {
      const vid = videoRef.current;
      if (vid) {
        if (startPlaying) {
          vid.play().catch(() => {});
        } else if (isPlaying) {
          vid.pause();
        } else {
          vid.play().catch(() => {});
        }
      }
      return;
    }
    autoStartNextRef.current = startPlaying;
    setActiveIdx(index);
  }

  function playAllFromStart() {
    setSeriesComplete(false);
    setAutoAdvance(true);
    if (activeIdx === 0) {
      const vid = videoRef.current;
      if (vid) {
        vid.currentTime = 0;
        vid.play().catch(() => {});
      }
      return;
    }
    autoStartNextRef.current = true;
    setActiveIdx(0);
  }

  function handleVideoEnded() {
    markWatched(activeIdx);
    setIsPlaying(false);

    if (!autoAdvance) return;

    if (activeIdx < INTRO_VIDEOS.length - 1) {
      autoStartNextRef.current = true;
      setActiveIdx(activeIdx + 1);
      return;
    }

    if (loopPlaylist) {
      autoStartNextRef.current = true;
      setActiveIdx(0);
    } else {
      setSeriesComplete(true);
    }
  }

  function handlePrev() {
    const prevIdx = activeIdx > 0 ? activeIdx - 1 : INTRO_VIDEOS.length - 1;
    selectVideo(prevIdx, true);
  }

  function handleNext() {
    const nextIdx = activeIdx < INTRO_VIDEOS.length - 1 ? activeIdx + 1 : 0;
    selectVideo(nextIdx, true);
  }

  return (
    <div className="space-y-6">
      {/* Header & Top Action Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="border-l-4 border-[#7a0d27] pl-3.5 space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#fdf2f4] border border-[#e7c5ce] text-[#7a0d27] text-[10px] font-extrabold uppercase tracking-wider">
            <Film className="w-3 h-3 text-[#d49a24]" /> Platform Introduction Series • 5 Videos
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1f1216]">
            Watch <span className="text-[#7a0d27]">MyPrepMaster</span> in Action
          </h2>
          <p className="text-xs sm:text-sm text-[#6e5a60] max-w-2xl">
            Watch all 5 bilingual introduction videos back-to-back in one continuous stream, or pick any video from the playlist.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={playAllFromStart}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-extrabold shadow-sm transition"
          >
            <Play className="w-3.5 h-3.5 text-[#e5b339] fill-[#e5b339]" />
            Play All Back-to-Back (1 → 5)
          </button>

          <button
            type="button"
            onClick={() => setAutoAdvance((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-bold transition ${
              autoAdvance
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-[#faf6f2] border-[#eadcdf] text-[#5d4249]"
            }`}
          >
            <ListVideo className="w-3.5 h-3.5" />
            Auto-Next: {autoAdvance ? "ON" : "OFF"}
          </button>

          <button
            type="button"
            onClick={() => setLoopPlaylist((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-bold transition ${
              loopPlaylist
                ? "bg-[#fef7e5] border-[#edd086] text-[#7a4b06]"
                : "bg-[#faf6f2] border-[#eadcdf] text-[#5d4249]"
            }`}
          >
            <Repeat className="w-3.5 h-3.5" />
            Loop: {loopPlaylist ? "ON" : "OFF"}
          </button>
        </div>
      </div>

      {/* Main Theater Player + 5-Clip Back-to-Back Queue */}
      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        {/* Main 1080p Player */}
        <div className="lg:col-span-8 bg-[#1b080e] rounded-2xl border border-[#4f1727] overflow-hidden shadow-lg flex flex-col justify-between">
          {/* Sequence Step Bar */}
          <div className="px-4 py-2.5 bg-[#2a0b15] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-white">
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-2 py-0.5 rounded-md bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase shrink-0">
                {activeVideo.partLabel}
              </span>
              <span className="font-bold truncate">{activeVideo.title}</span>
              <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-white/10 text-[10px] text-[#f3cfd8] shrink-0">
                {activeVideo.languageTag}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? "Unmute video" : "Mute video"}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#f3cfd8] transition"
                title={muted ? "Unmute" : "Mute"}
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous introduction video"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold transition"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next introduction video"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold transition"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Responsive 16:9 HTML5 Player */}
          <div className="relative aspect-video bg-black w-full">
            <video
              key={activeVideo.src}
              ref={videoRef}
              src={activeVideo.src}
              controls
              playsInline
              muted={muted}
              preload="metadata"
              onEnded={handleVideoEnded}
              onPlay={() => {
                setSeriesComplete(false);
                setIsPlaying(true);
              }}
              onPause={() => setIsPlaying(false)}
              className="w-full h-full object-contain bg-black"
            />
          </div>

          {/* Caption + Back-to-Back Step Progress */}
          <div className="px-4 py-3 bg-[#240911] border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#fdf4f6]">{activeVideo.subtitle}</div>
              {seriesComplete && (
                <div className="text-[11px] text-[#e5b339] font-bold mt-0.5">
                  All 5 introduction videos finished playing back-to-back.
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {seriesComplete ? (
                <button
                  type="button"
                  onClick={playAllFromStart}
                  className="px-3 py-1.5 rounded-lg bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-xs font-extrabold inline-flex items-center gap-1"
                >
                  <Repeat className="w-3.5 h-3.5" /> Replay Series
                </button>
              ) : (
                <div className="flex items-center gap-1" aria-label="Playlist steps">
                  {INTRO_VIDEOS.map((vid, idx) => (
                    <button
                      key={vid.id}
                      type="button"
                      onClick={() => selectVideo(idx, true)}
                      aria-label={`Play ${vid.partLabel}: ${vid.title}`}
                      className={`h-2 rounded-full transition-all ${
                        idx === activeIdx
                          ? "w-7 bg-[#e5b339]"
                          : watchedIndices.includes(idx)
                          ? "w-3 bg-emerald-400"
                          : "w-3 bg-white/25 hover:bg-white/50"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Back-to-Back Playlist Queue (1 -> 5) */}
        <div className="lg:col-span-4 bg-[#faf6f2] rounded-2xl border border-[#eadcdf] p-3.5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between px-1">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#7a0d27]">
              Back-to-Back Playlist (5)
            </div>
            <span className="text-[11px] font-bold text-[#5d4249]">
              {activeIdx + 1} / {INTRO_VIDEOS.length}
            </span>
          </div>

          <div className="space-y-2 flex-1">
            {INTRO_VIDEOS.map((vid, idx) => {
              const isCurrent = idx === activeIdx;
              const isWatched = watchedIndices.includes(idx);
              return (
                <button
                  key={vid.id}
                  type="button"
                  onClick={() => selectVideo(idx, true)}
                  className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${
                    isCurrent
                      ? "bg-[#7a0d27] text-white border-[#7a0d27] shadow-md shadow-[#7a0d27]/15"
                      : "bg-white hover:bg-[#fdf2f4] text-[#1f1216] border-[#eadcdf]"
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 mt-0.5 ${
                      isCurrent
                        ? "bg-[#e5b339] text-[#2b1016]"
                        : isWatched
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-[#fdf2f4] text-[#7a0d27] border border-[#efd7dc]"
                    }`}
                  >
                    {isCurrent ? (
                      isPlaying ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5 ml-0.5" />
                      )
                    ) : isWatched ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      vid.order
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`text-[10px] font-extrabold uppercase tracking-wider ${
                          isCurrent ? "text-[#e5b339]" : "text-[#7a0d27]"
                        }`}
                      >
                        {vid.badge}
                      </span>
                      <span
                        className={`text-[10px] font-semibold shrink-0 ${
                          isCurrent ? "text-[#f3cfd8]" : "text-[#6e5a60]"
                        }`}
                      >
                        {vid.languageTag}
                      </span>
                    </div>
                    <div className="text-xs font-extrabold truncate mt-0.5">{vid.title}</div>
                    <div
                      className={`text-[11px] line-clamp-1 mt-0.5 ${
                        isCurrent ? "text-[#f7dde3]" : "text-[#5d4249]"
                      }`}
                    >
                      {vid.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="px-2 pt-2 border-t border-[#eadcdf] text-[11px] text-[#5d4249] flex items-center justify-between">
            <span>Plays automatically in sequence</span>
            <span className="font-bold text-[#7a0d27]">1080p HD</span>
          </div>
        </div>
      </div>
    </div>
  );
}
