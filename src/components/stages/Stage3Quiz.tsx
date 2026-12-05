import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Heart, Music, RotateCcw, Sparkles, XCircle } from "lucide-react";
import { Butterfly, ConfettiCanvas } from "../MagicalMotifs";
import { musicEngine } from "../../utils/audioEngine";

interface Stage3QuizProps {
  onUnlockNext: () => void;
}

interface QuizQuestion {
  id: number;
  icon: "music" | "heart";
  question: string;
  options: string[];
  correctAnswer: string;
  correctMessage: string;
  wrongHint: string;
}

const QUESTIONS: [QuizQuestion, QuizQuestion] = [
  {
    id: 1,
    icon: "music",
    question: "Which song is closest to your heart?",
    options: [
      "Inkem Inkem Inkem Kaavaale",
      "Akasham Ee Nathidho, Anuragam Annatido",
      "Samajavaragamana",
      "Nee Kallalona",
    ],
    correctAnswer: "Akasham Ee Nathidho, Anuragam Annatido",
    correctMessage: "Yes! That timeless melody lives right in the heart ❤️🎶",
    wrongHint: "Ooh, almost! Think of that soulful classic closest to your heart — try again ✨",
  },
  {
    id: 2,
    icon: "heart",
    question: "Which animal do I love the most?",
    options: ["Cats", "Rabbits", "Dogs", "Butterflies"],
    correctAnswer: "Dogs",
    correctMessage: "You know me so well! Loyal, adorable Dogs — always 🐶❤️",
    wrongHint: "Close guess! Think of the most loyal, cuddly furry best friend — give it another try 🐾",
  },
];

export const Stage3Quiz: React.FC<Stage3QuizProps> = ({ onUnlockNext }) => {
  const [questionIndex, setQuestionIndex] = useState<0 | 1>(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "correct" | "wrong">("idle");
  const [solved, setSolved] = useState<[boolean, boolean]>([false, false]);
  const [confettiKey, setConfettiKey] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);

  const current = QUESTIONS[questionIndex];
  const bothSolved = solved[0] && solved[1];

  const handleSelect = (option: string) => {
    if (status === "correct") return;
    setSelected(option);

    if (option === current.correctAnswer) {
      setStatus("correct");
      musicEngine.playChime("correct");
      setConfettiKey((k) => k + 1);
      setSolved((prev) => {
        const next: [boolean, boolean] = [...prev] as [boolean, boolean];
        next[questionIndex] = true;
        return next;
      });
    } else {
      setStatus("wrong");
      setShakeKey((k) => k + 1);
      musicEngine.playChime("wrong");
    }
  };

  const handleRetry = () => {
    setSelected(null);
    setStatus("idle");
  };

  const handleNextQuestion = () => {
    if (questionIndex === 0 && solved[0]) {
      musicEngine.playChime("sparkle");
      setQuestionIndex(1);
      setSelected(null);
      setStatus("idle");
    }
  };

  return (
    <section className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center px-4 sm:px-6 py-16 text-center">
      <ConfettiCanvas active={confettiKey > 0} burstKey={confettiKey} />

      <div className="relative z-20 w-full max-w-xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 flex items-center justify-center gap-3"
        >
          <Butterfly size={30} variant="pink" flapSpeed="0.33s" className="-rotate-12" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-pink-100 border border-white/25 backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 text-amber-200" />
            A Little Birthday Quiz
          </span>
          <Butterfly size={30} variant="lavender" flapSpeed="0.38s" className="rotate-12" />
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="font-display text-3xl sm:text-5xl font-bold text-white text-glow-soft mb-6"
        >
          Two Sweet Questions ❤️
        </motion.h2>

        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.96 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="glass-dream rounded-3xl p-5 sm:p-8 text-left"
          >
            {/* Question header */}
            <div className="flex items-center justify-between mb-4">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-pink-100/90">
                {current.icon === "music" ? (
                  <Music className="w-4 h-4 text-pink-200" />
                ) : (
                  <Heart className="w-4 h-4 text-pink-200 fill-pink-200/40" />
                )}
                Question {questionIndex + 1} of 2
              </span>
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span
                  className={`h-2.5 w-2.5 rounded-full transition-all ${
                    solved[0]
                      ? "bg-emerald-300 shadow-[0_0_10px_#6ee7b7]"
                      : questionIndex === 0
                      ? "bg-pink-300 scale-110"
                      : "bg-white/30"
                  }`}
                />
                <span
                  className={`h-2.5 w-2.5 rounded-full transition-all ${
                    solved[1]
                      ? "bg-emerald-300 shadow-[0_0_10px_#6ee7b7]"
                      : questionIndex === 1
                      ? "bg-pink-300 scale-110"
                      : "bg-white/30"
                  }`}
                />
              </div>
            </div>

            <h3 className="font-display text-2xl sm:text-3xl font-bold text-white leading-snug mb-6 text-center">
              {current.question}
            </h3>

            {/* Four options */}
            <motion.div
              key={shakeKey}
              animate={status === "wrong" ? { x: [0, -8, 8, -6, 6, 0] } : { x: 0 }}
              transition={{ duration: 0.4 }}
              className="space-y-3"
            >
              {current.options.map((option, idx) => {
                const isSelected = selected === option;
                const isCorrectChoice =
                  status === "correct" && option === current.correctAnswer;
                const isWrongChoice = status === "wrong" && isSelected;
                const letter = ["A", "B", "C", "D"][idx];

                return (
                  <motion.button
                    key={option}
                    type="button"
                    whileHover={status !== "correct" ? { scale: 1.015 } : undefined}
                    whileTap={status !== "correct" ? { scale: 0.985 } : undefined}
                    onClick={() => handleSelect(option)}
                    disabled={status === "correct"}
                    className={`w-full flex items-center gap-3.5 rounded-2xl px-4 py-3.5 sm:py-4 text-left text-sm sm:text-base font-semibold transition-all duration-300 border ${
                      isCorrectChoice
                        ? "bg-gradient-to-r from-emerald-400/35 to-pink-400/35 border-emerald-200 text-white shadow-[0_0_24px_rgba(110,231,183,0.45)]"
                        : isWrongChoice
                        ? "bg-rose-500/30 border-rose-300 text-rose-50 shadow-[0_0_18px_rgba(251,113,133,0.4)]"
                        : "bg-white/14 hover:bg-white/24 border-white/28 text-white/95"
                    } ${status === "correct" && !isCorrectChoice ? "opacity-55" : ""}`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold border ${
                        isCorrectChoice
                          ? "bg-emerald-300 text-purple-950 border-emerald-100"
                          : isWrongChoice
                          ? "bg-rose-300 text-rose-950 border-rose-100"
                          : "bg-white/20 text-white border-white/30"
                      }`}
                    >
                      {letter}
                    </span>
                    <span className="flex-1 leading-snug">{option}</span>
                    {isCorrectChoice && (
                      <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-200" />
                    )}
                    {isWrongChoice && (
                      <XCircle className="w-5 h-5 shrink-0 text-rose-200" />
                    )}
                  </motion.button>
                );
              })}
            </motion.div>

            {/* Feedback Banner */}
            <AnimatePresence mode="wait">
              {status === "wrong" && (
                <motion.div
                  key="wrong"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="mt-5 rounded-2xl bg-rose-500/25 border border-rose-200/45 px-4 py-3.5 text-center"
                >
                  <p className="text-sm text-rose-50 font-medium">
                    {current.wrongHint}
                  </p>
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/20 hover:bg-white/30 px-4 py-1.5 text-xs font-bold text-white transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Try Again
                  </button>
                </motion.div>
              )}

              {status === "correct" && (
                <motion.div
                  key="correct"
                  initial={{ opacity: 0, scale: 0.94, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-6 rounded-2xl bg-gradient-to-r from-pink-400/30 via-purple-400/25 to-emerald-300/25 border border-white/45 px-4 py-4 text-center"
                >
                  <p className="text-sm sm:text-base font-bold text-white">
                    {current.correctMessage}
                  </p>

                  {questionIndex === 0 ? (
                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="btn-magic mt-4 inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm sm:text-base font-bold text-white border border-white/50"
                    >
                      <span>Next Question</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : bothSolved ? (
                    <div className="mt-4">
                      <p className="text-xs sm:text-sm text-amber-100 mb-3 font-medium">
                        Both answers right! Our special memory collage is now unlocked ✨
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          musicEngine.playChime("celebrate");
                          onUnlockNext();
                        }}
                        className="btn-magic inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm sm:text-base font-bold text-white border border-white/50"
                      >
                        <span>Open Memory Gallery ❤️</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  ) : null}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
};
