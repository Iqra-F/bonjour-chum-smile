interface QuickVerificationFormProps {
  userName: string;
  onYes: () => void;
  onNo: () => void;
}

export const QuickVerificationForm = ({ userName, onYes, onNo }: QuickVerificationFormProps) => {
  return (
    <>
      <div className="mb-5 text-center">
        <h3 className="text-[#112359] text-[22px] font-semibold mb-1.5">Welcome back! 👋</h3>
        <p className="text-slate-500 text-sm leading-tight m-0">
          Continue as <strong>{userName}</strong>?
        </p>
      </div>

      <div className="flex flex-col gap-3 mt-5 w-full max-w-[320px] mx-auto items-center">
        <button
          onClick={onYes}
          className="px-5 py-3.5 border-2 border-emerald-400 rounded-lg text-base font-semibold cursor-pointer transition-all w-full max-w-[320px] bg-gradient-to-br from-emerald-400 to-emerald-600 text-[#112359] hover:translate-y-[-2px] hover:shadow-lg"
        >
          Yes, that's me
        </button>
        <button
          onClick={onNo}
          className="bg-white text-slate-600 border-2 border-slate-200 px-5 py-3.5 rounded-lg text-base font-semibold cursor-pointer transition-all w-full max-w-[320px] hover:border-slate-300 hover:text-slate-700"
        >
          No, I'm someone else
        </button>
      </div>
    </>
  );
};
