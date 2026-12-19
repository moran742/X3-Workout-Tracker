import { useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { ExerciseSpec } from '../types/x3';

interface ExerciseIllustrationProps {
  exercise: ExerciseSpec;
  onInspect?: (exercise: ExerciseSpec) => void;
  size?: 'card' | 'modal' | 'guide';
}

function BicepCurlSvg() {
  return (
    <svg
      viewBox="0 0 400 300"
      className="w-full h-full object-contain"
      role="img"
      aria-label="Technical illustration of X3 Bicep Drag Curl on ground plate"
    >
      <rect width="400" height="300" fill="#EAECEF" />

      {/* Ground Plate */}
      <polygon
        points="144,264 256,254 270,262 158,272"
        fill="#27303F"
        stroke="#111827"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <polygon
        points="144,264 158,272 158,276 144,268"
        fill="#111827"
      />

      {/* Orange Resistance Band (under plate up to bar ends) */}
      <path
        d="M167,264 L238,257"
        stroke="#EA580C"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M163,265 L146,144"
        stroke="#EA580C"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M242,257 L247,140"
        stroke="#EA580C"
        strokeWidth="6"
        strokeLinecap="round"
      />
      {/* Band outlines */}
      <path d="M160,265 L143,144" stroke="#1E293B" strokeWidth="1.2" />
      <path d="M166,265 L149,144" stroke="#1E293B" strokeWidth="1.2" />
      <path d="M239,257 L244,140" stroke="#1E293B" strokeWidth="1.2" />
      <path d="M245,257 L250,140" stroke="#1E293B" strokeWidth="1.2" />

      {/* Legs & Shoes */}
      {/* Back leg */}
      <path
        d="M214,182 L222,220 L226,252 L242,253 L236,216 L232,180 Z"
        fill="#F8FAFC"
        stroke="#1E293B"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M224,249 L250,253 C255,254 256,259 250,260 L224,258 Z"
        fill="#475569"
        stroke="#1E293B"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Front leg */}
      <path
        d="M174,184 L177,225 L176,258 L192,258 L196,222 L198,184 Z"
        fill="#F8FAFC"
        stroke="#1E293B"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M174,255 L204,260 C209,261 209,267 203,267 L173,264 Z"
        fill="#475569"
        stroke="#1E293B"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Shorts */}
      <path
        d="M173,144 L229,144 L236,187 L207,187 L203,168 L198,189 L168,189 Z"
        fill="#334155"
        stroke="#1E293B"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Torso / Athletic Shirt */}
      <path
        d="M173,77 C185,72 214,72 228,80 L234,116 L228,146 L174,146 L170,112 Z"
        fill="#475569"
        stroke="#1E293B"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Chest contour */}
      <path d="M188,106 Q204,112 220,104" fill="none" stroke="#1E293B" strokeWidth="1.4" opacity="0.55" />

      {/* Neck & Head */}
      <path
        d="M192,62 L192,76 C198,80 207,79 211,74 L211,60 Z"
        fill="#F1F5F9"
        stroke="#1E293B"
        strokeWidth="2"
      />
      <path
        d="M191,42 C191,29 212,26 218,37 C222,44 221,57 215,63 C209,68 197,66 193,58 C191,53 191,48 191,42 Z"
        fill="#F8FAFC"
        stroke="#1E293B"
        strokeWidth="2"
      />
      {/* Hair */}
      <path
        d="M191,45 C189,33 198,26 209,28 C216,29 219,35 218,39 C211,36 202,37 197,43 L194,50 Z"
        fill="#475569"
        stroke="#1E293B"
        strokeWidth="1.8"
      />

      {/* Back Arm (elbows tucked behind ribs, curling upward) */}
      <path
        d="M225,86 L237,122 C239,129 235,137 228,139 L238,141"
        fill="none"
        stroke="#1E293B"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M225,86 L237,122 C239,129 235,137 228,139 L238,141"
        fill="none"
        stroke="#F8FAFC"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Steel X3 Bar (curled to mid-chest/upper abs) */}
      <line
        x1="132"
        y1="145"
        x2="262"
        y2="139"
        stroke="#1E293B"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <line
        x1="132"
        y1="145"
        x2="262"
        y2="139"
        stroke="#CBD5E1"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <line
        x1="134"
        y1="143"
        x2="260"
        y2="137"
        stroke="#F8FAFC"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Orange Hook Loops on Bar */}
      <rect x="142" y="138" width="8" height="12" rx="2" fill="#EA580C" stroke="#1E293B" strokeWidth="1.5" />
      <rect x="242" y="133" width="8" height="12" rx="2" fill="#EA580C" stroke="#1E293B" strokeWidth="1.5" />

      {/* Front Arm (drag curl: elbow pinned back, forearm curled up to bar) */}
      <path
        d="M174,84 L161,128 C159,135 163,143 171,143 L186,142"
        fill="none"
        stroke="#1E293B"
        strokeWidth="15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M174,84 L161,128 C159,135 163,143 171,143 L186,142"
        fill="none"
        stroke="#F8FAFC"
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Shirt sleeve */}
      <path
        d="M175,78 L163,88 L171,106 L184,96 Z"
        fill="#475569"
        stroke="#1E293B"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Underhand Hands on Bar */}
      <rect x="176" y="136" width="15" height="13" rx="5" fill="#F8FAFC" stroke="#1E293B" strokeWidth="2" />
      <rect x="223" y="134" width="15" height="13" rx="5" fill="#F8FAFC" stroke="#1E293B" strokeWidth="2" />

      {/* Subtle upward curl motion arrow */}
      <path
        d="M118,162 C113,146 116,130 124,119"
        fill="none"
        stroke="#EA580C"
        strokeWidth="2"
        strokeDasharray="4 3"
        strokeLinecap="round"
      />
      <polygon points="127,114 119,120 126,124" fill="#EA580C" />
    </svg>
  );
}

function CalfRaiseSvg() {
  return (
    <svg
      viewBox="0 0 400 300"
      className="w-full h-full object-contain"
      role="img"
      aria-label="Technical illustration of X3 Standing Calf Raise on ground plate"
    >
      <rect width="400" height="300" fill="#EAECEF" />

      {/* Ground Plate */}
      <polygon
        points="146,266 254,256 268,264 160,274"
        fill="#27303F"
        stroke="#111827"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <polygon points="146,266 160,274 160,278 146,270" fill="#111827" />

      {/* Orange Resistance Band from under plate to bar ends */}
      <path d="M168,266 L240,259" stroke="#EA580C" strokeWidth="5" strokeLinecap="round" />
      <path d="M163,266 L151,152" stroke="#EA580C" strokeWidth="6" strokeLinecap="round" />
      <path d="M242,258 L249,149" stroke="#EA580C" strokeWidth="6" strokeLinecap="round" />
      <path d="M160,266 L148,152" stroke="#1E293B" strokeWidth="1.2" />
      <path d="M166,266 L154,152" stroke="#1E293B" strokeWidth="1.2" />
      <path d="M239,258 L246,149" stroke="#1E293B" strokeWidth="1.2" />
      <path d="M245,258 L252,149" stroke="#1E293B" strokeWidth="1.2" />

      {/* Legs raised high onto toes (heels elevated off plate edge) */}
      {/* Back leg */}
      <path
        d="M210,164 L217,208 L216,238 L230,240 L232,205 L228,164 Z"
        fill="#F8FAFC"
        stroke="#1E293B"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Elevated back foot (ball of foot on plate, heel raised) */}
      <path
        d="M214,234 L229,237 L244,254 L232,257 L220,247 L212,243 Z"
        fill="#475569"
        stroke="#1E293B"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Front leg */}
      <path
        d="M174,166 L178,210 L177,242 L192,244 L195,208 L196,166 Z"
        fill="#F8FAFC"
        stroke="#1E293B"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Calf muscle definition */}
      <path d="M179,212 C174,221 175,231 179,237" fill="none" stroke="#1E293B" strokeWidth="1.4" opacity="0.6" />
      {/* Elevated front foot */}
      <path
        d="M175,238 L191,241 L207,260 L195,263 L182,251 L173,247 Z"
        fill="#475569"
        stroke="#1E293B"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Shorts */}
      <path
        d="M172,126 L228,126 L234,170 L206,170 L202,150 L197,171 L168,171 Z"
        fill="#334155"
        stroke="#1E293B"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Torso upright */}
      <path
        d="M172,62 C186,57 215,57 228,65 L233,102 L228,128 L173,128 L169,96 Z"
        fill="#475569"
        stroke="#1E293B"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Neck & Head */}
      <path
        d="M192,48 L192,61 C198,65 206,64 211,59 L211,46 Z"
        fill="#F1F5F9"
        stroke="#1E293B"
        strokeWidth="2"
      />
      <path
        d="M191,30 C191,18 212,15 218,26 C222,33 221,44 215,50 C209,54 197,52 193,45 C191,40 191,35 191,30 Z"
        fill="#F8FAFC"
        stroke="#1E293B"
        strokeWidth="2"
      />
      <path
        d="M191,33 C189,22 198,15 209,17 C216,18 219,23 218,28 C211,25 202,26 197,31 L194,38 Z"
        fill="#475569"
        stroke="#1E293B"
        strokeWidth="1.8"
      />

      {/* Arms hanging straight down holding bar at hips */}
      <path
        d="M227,70 L232,147"
        stroke="#1E293B"
        strokeWidth="13"
        strokeLinecap="round"
      />
      <path
        d="M227,70 L232,147"
        stroke="#F8FAFC"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="M173,70 L170,150"
        stroke="#1E293B"
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d="M173,70 L170,150"
        stroke="#F8FAFC"
        strokeWidth="10"
        strokeLinecap="round"
      />
      {/* Left sleeve */}
      <path d="M174,64 L163,75 L167,92 L180,86 Z" fill="#475569" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />

      {/* Steel X3 Bar at hip height */}
      <line x1="138" y1="152" x2="264" y2="148" stroke="#1E293B" strokeWidth="10" strokeLinecap="round" />
      <line x1="138" y1="152" x2="264" y2="148" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" />
      <line x1="140" y1="150" x2="262" y2="146" stroke="#F8FAFC" strokeWidth="1.5" strokeLinecap="round" />
      {/* Hook loops */}
      <rect x="147" y="146" width="8" height="12" rx="2" fill="#EA580C" stroke="#1E293B" strokeWidth="1.5" />
      <rect x="245" y="143" width="8" height="12" rx="2" fill="#EA580C" stroke="#1E293B" strokeWidth="1.5" />

      {/* Hands */}
      <rect x="163" y="144" width="14" height="13" rx="5" fill="#F8FAFC" stroke="#1E293B" strokeWidth="2" />
      <rect x="225" y="142" width="14" height="13" rx="5" fill="#F8FAFC" stroke="#1E293B" strokeWidth="2" />

      {/* Vertical heel-raise arrow indicator */}
      <path
        d="M132,256 L132,226"
        stroke="#EA580C"
        strokeWidth="2"
        strokeDasharray="4 3"
        strokeLinecap="round"
      />
      <polygon points="132,220 127,229 137,229" fill="#EA580C" />
    </svg>
  );
}

export function ExerciseIllustration({
  exercise,
  onInspect,
  size = 'card',
}: ExerciseIllustrationProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const containerClasses =
    size === 'modal'
      ? 'relative w-full aspect-[4/3] bg-[#EAECEF] rounded-xl overflow-hidden border border-slate-200'
      : size === 'guide'
        ? 'relative w-full aspect-[4/3] bg-[#EAECEF] rounded-lg overflow-hidden border border-slate-200'
        : 'relative w-full sm:w-44 md:w-48 shrink-0 aspect-[4/3] bg-[#EAECEF] rounded-lg overflow-hidden border border-slate-200 group';

  const content = exercise.svgKey === 'bicep-curl' ? (
    <BicepCurlSvg />
  ) : exercise.svgKey === 'calf-raise' ? (
    <CalfRaiseSvg />
  ) : exercise.imagePath && !imgFailed ? (
    <img
      src={exercise.imagePath}
      alt={`X3 ${exercise.name} form illustration — ${exercise.setupLabel}`}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className="w-full h-full object-cover"
    />
  ) : (
    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-600">
      <span className="font-display font-semibold text-sm text-slate-800">{exercise.name}</span>
      <span className="text-xs text-slate-500 mt-1">{exercise.setupLabel}</span>
    </div>
  );

  if (onInspect) {
    return (
      <button
        type="button"
        onClick={() => onInspect(exercise)}
        className={`${containerClasses} text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-2`}
        title={`View ${exercise.name} form guide`}
        aria-label={`View form guide for ${exercise.name}`}
      >
        {content}
        <span className="absolute bottom-2 right-2 flex items-center gap-1 bg-slate-900/80 text-white text-[11px] font-medium px-2 py-1 rounded-md opacity-90 group-hover:opacity-100 transition-opacity">
          <Maximize2 className="w-3 h-3" aria-hidden="true" />
          <span>Form</span>
        </span>
      </button>
    );
  }

  return <div className={containerClasses}>{content}</div>;
}
