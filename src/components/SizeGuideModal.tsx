import { X } from "lucide-react";

interface SizeGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SIZE_ROWS = [
  { size: "S", chest: '22.5"', length: '26.0"', shoulder: '21.5"', sleeve: '23.0"' },
  { size: "M", chest: '23.5"', length: '27.0"', shoulder: '22.5"', sleeve: '23.5"' },
  { size: "L", chest: '24.5"', length: '28.0"', shoulder: '23.5"', sleeve: '24.0"' },
  { size: "XL", chest: '26.0"', length: '29.0"', shoulder: '24.5"', sleeve: '24.5"' },
  { size: "XXL", chest: '27.5"', length: '30.0"', shoulder: '25.5"', sleeve: '25.0"' },
];

export function SizeGuideModal({ isOpen, onClose }: SizeGuideModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-lg bg-white p-7 text-[#111111] shadow-2xl">
        <div className="flex items-start justify-between border-b border-neutral-200 pb-4">
          <div>
            <p className="text-[10px] tracking-[0.22em] text-neutral-500 uppercase">
              GARMENT SPECIFICATIONS
            </p>
            <h3 className="font-display mt-1 text-base font-bold tracking-[0.06em] uppercase">
              SIZE GUIDE — BOXY RELAXED FIT
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close size guide"
            className="rounded-full p-1.5 text-neutral-500 transition hover:bg-neutral-100 hover:text-black"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-neutral-600">
          Pre-shrunk through our mineral pigment bath. Designed with a slightly dropped
          shoulder and structured boxy drape. Take your normal size for an intentional
          relaxed fit, or size down for a closer silhouette.
        </p>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-900 text-[10px] font-semibold tracking-[0.18em] text-neutral-500 uppercase">
                <th className="py-2.5">Size</th>
                <th className="py-2.5">Chest</th>
                <th className="py-2.5">Length</th>
                <th className="py-2.5">Shoulder</th>
                <th className="py-2.5">Sleeve</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {SIZE_ROWS.map((row) => (
                <tr key={row.size}>
                  <td className="py-2.5 font-semibold text-black">{row.size}</td>
                  <td className="py-2.5 text-neutral-600">{row.chest}</td>
                  <td className="py-2.5 text-neutral-600">{row.length}</td>
                  <td className="py-2.5 text-neutral-600">{row.shoulder}</td>
                  <td className="py-2.5 text-neutral-600">{row.sleeve}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-[10px] tracking-[0.14em] text-neutral-400 uppercase">
          MEASURED FLAT IN INCHES · TOLERANCE ±0.5&quot; DUE TO HAND GARMENT DYEING
        </p>
      </div>
    </div>
  );
}
