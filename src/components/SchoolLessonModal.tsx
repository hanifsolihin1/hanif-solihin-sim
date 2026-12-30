import { useState } from 'react';
import { BookOpen, CheckCircle2, GraduationCap, X, XCircle } from 'lucide-react';
import { soundEngine } from '../game/audio';

interface LessonQuestion {
  q: string;
  options: string[];
  answer: number;
  note: string;
}

const SUBJECTS: Array<{ id: string; name: string; teacher: string; questions: LessonQuestion[] }> = [
  {
    id: 'informatika',
    name: 'Informatika',
    teacher: 'Pak Budi, S.Kom',
    questions: [
      {
        q: 'Fungsi utama aplikasi VMware Player adalah...',
        options: [
          'Mengedit foto di HP',
          'Menjalankan OS lain secara virtual & terisolasi',
          'Menambah kapasitas RAM fisik',
          'Menghapus seluruh file Windows',
        ],
        answer: 1,
        note: 'VMware Player membuat mesin virtual agar kita bisa mencoba OS lain dengan aman.',
      },
      {
        q: 'Mengapa file mencurigakan sebaiknya diuji di Sandbox?',
        options: [
          'Agar tidak merusak sistem utama',
          'Supaya internet jadi lebih cepat',
          'Agar layar menjadi lebih terang',
          'Untuk menghemat baterai laptop',
        ],
        answer: 0,
        note: 'Sandbox mengisolasi eksperimen sehingga sistem operasi utama tetap aman.',
      },
      {
        q: 'Kepanjangan dari CPU adalah...',
        options: [
          'Central Processing Unit',
          'Computer Power Utility',
          'Control Panel User',
          'Central Program Unit',
        ],
        answer: 0,
        note: 'CPU adalah otak pemroses utama dalam komputer.',
      },
    ],
  },
  {
    id: 'matematika',
    name: 'Matematika',
    teacher: 'Pak Ahmad, S.Pd',
    questions: [
      {
        q: 'Jika f(x) = 2x² - 4x + 6, turunan pertama f\'(x) adalah...',
        options: ['2x - 4', '4x - 4', '4x + 6', 'x² - 4'],
        answer: 1,
        note: 'Turunan 2x² adalah 4x, turunan -4x adalah -4, dan turunan konstanta 6 adalah 0.',
      },
      {
        q: 'Nilai x yang memenuhi 4x - 4 = 0 adalah...',
        options: ['0', '1', '2', '4'],
        answer: 1,
        note: '4x = 4 maka x = 1.',
      },
      {
        q: 'Berapakah hasil dari 15% × 200?',
        options: ['20', '25', '30', '35'],
        answer: 2,
        note: '0,15 × 200 = 30.',
      },
    ],
  },
  {
    id: 'bahasa',
    name: 'Bahasa Indonesia',
    teacher: 'Bu Siti, M.Pd',
    questions: [
      {
        q: 'Kalimat utama dalam paragraf disebut juga...',
        options: ['Ide pokok', 'Konjungsi', 'Imbuhan', 'Anekdot'],
        answer: 0,
        note: 'Kalimat utama memuat ide pokok yang menjadi inti sebuah paragraf.',
      },
      {
        q: 'Penulisan nama sekolah yang tepat sesuai EYD adalah...',
        options: ['sma it izzuddin', 'Sma It Izzuddin', 'SMA IT Izzuddin', 'SMA it IZZUDDIN'],
        answer: 2,
        note: 'Singkatan nama lembaga ditulis kapital (SMA IT) diikuti nama dengan huruf awal kapital.',
      },
      {
        q: 'Sinonim kata "unggul" adalah...',
        options: ['Lemah', 'Terbaik', 'Biasa', 'Lambat'],
        answer: 1,
        note: '"Unggul" bermakna lebih tinggi, pandai, atau terbaik.',
      },
    ],
  },
];

interface SchoolLessonModalProps {
  onClose: () => void;
  onComplete: (xp: number, money: number, title: string, detail: string) => void;
}

export function SchoolLessonModal({ onClose, onComplete }: SchoolLessonModalProps) {
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [qIdx, setQIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const subject = SUBJECTS.find((s) => s.id === subjectId) || null;
  const currentQ = subject ? subject.questions[qIdx] : null;

  const chooseSubject = (id: string) => {
    soundEngine.playClick();
    setSubjectId(id);
    setQIdx(0);
    setSelected(null);
    setCorrectCount(0);
    setFinished(false);
  };

  const answer = (idx: number) => {
    if (selected !== null || !currentQ) return;
    setSelected(idx);
    if (idx === currentQ.answer) {
      setCorrectCount((c) => c + 1);
      soundEngine.playInteract();
    } else {
      soundEngine.playHover();
    }
  };

  const next = () => {
    if (!subject) return;
    soundEngine.playClick();
    if (qIdx + 1 < subject.questions.length) {
      setQIdx((i) => i + 1);
      setSelected(null);
    } else {
      setFinished(true);
      const earnedXp = 40 + correctCount * 35;
      const earnedRp = correctCount * 5000;
      onComplete(
        earnedXp,
        earnedRp,
        `Belajar ${subject.name} Selesai`,
        `Benar ${correctCount}/${subject.questions.length}! +${earnedXp} XP${earnedRp > 0 ? `, +Rp${earnedRp.toLocaleString('id-ID')}` : ''}`
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-emerald-400/35 bg-[#101916] text-white shadow-[0_28px_80px_rgba(0,0,0,0.88)]">
        <div className="flex items-center justify-between border-b border-white/10 bg-[#182923] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <GraduationCap className="h-5 w-5 text-[#f5a623]" />
            <div>
              <h2 className="font-display text-2xl font-extrabold uppercase leading-none">
                Kelas XI IPA 1 · SMA IT Izzuddin
              </h2>
              <p className="mt-0.5 text-[11px] text-white/65">
                Belajar langsung bersama guru untuk menambah XP &amp; uang saku
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded bg-white/10 hover:bg-red-500"
            aria-label="Tutup Kelas"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          {!subject ? (
            <div className="space-y-2.5">
              <div className="text-xs text-white/75 mb-2">Pilih mata pelajaran hari ini:</div>
              {SUBJECTS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => chooseSubject(s.id)}
                  className="flex w-full items-center justify-between rounded-lg border border-white/15 bg-black/35 px-4 py-3 text-left transition-colors hover:border-[#f5a623] hover:bg-emerald-900/30"
                >
                  <div className="flex items-center gap-3">
                    <BookOpen className="h-5 w-5 text-[#4ec271]" />
                    <div>
                      <div className="font-display text-xl font-bold uppercase">{s.name}</div>
                      <div className="text-[11px] text-white/60">Guru: {s.teacher}</div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#f5a623]">3 Soal →</span>
                </button>
              ))}
            </div>
          ) : finished ? (
            <div className="py-4 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#4ec271]" />
              <h3 className="mt-2 font-display text-3xl font-extrabold uppercase text-[#f5a623]">
                Alhamdulillah Selesai!
              </h3>
              <p className="mt-1 text-sm text-white/85">
                Nilai kamu di mapel <strong>{subject.name}</strong>: {correctCount}/{subject.questions.length} benar.
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <button
                  onClick={() => setSubjectId(null)}
                  className="rounded border border-white/25 px-4 py-2 font-display text-sm font-bold uppercase hover:bg-white/10"
                >
                  Mapel Lain
                </button>
                <button
                  onClick={onClose}
                  className="rounded bg-[#3ea35d] px-5 py-2 font-display text-sm font-extrabold uppercase text-black"
                >
                  Kembali ke Kelas
                </button>
              </div>
            </div>
          ) : (
            currentQ && (
              <div>
                <div className="mb-3 flex items-center justify-between text-xs text-white/65">
                  <span>{subject.name} · {subject.teacher}</span>
                  <span>Soal {qIdx + 1}/{subject.questions.length}</span>
                </div>
                <div className="rounded-lg bg-black/40 p-4 text-sm font-semibold text-white">
                  {currentQ.q}
                </div>
                <div className="mt-3 space-y-2">
                  {currentQ.options.map((opt, idx) => {
                    const isPicked = selected === idx;
                    const isRight = idx === currentQ.answer;
                    let cls = 'border-white/15 bg-white/5 hover:bg-white/15';
                    if (selected !== null) {
                      if (isRight) cls = 'border-emerald-400 bg-emerald-500/25 text-emerald-100';
                      else if (isPicked) cls = 'border-red-400 bg-red-500/25 text-red-100';
                    }
                    return (
                      <button
                        key={idx}
                        onClick={() => answer(idx)}
                        className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${cls}`}
                      >
                        <span>{opt}</span>
                        {selected !== null && isRight && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                        {selected !== null && isPicked && !isRight && <XCircle className="h-4 w-4 text-red-400" />}
                      </button>
                    );
                  })}
                </div>
                {selected !== null && (
                  <div className="mt-3 rounded bg-[#182923] p-3 text-xs text-white/85">
                    <div>{currentQ.note}</div>
                    <button
                      onClick={next}
                      className="mt-2.5 w-full rounded bg-[#f5a623] py-2 font-display text-sm font-extrabold uppercase text-black"
                    >
                      {qIdx + 1 < subject.questions.length ? 'Soal Berikutnya' : 'Lihat Hasil'}
                    </button>
                  </div>
                )}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
