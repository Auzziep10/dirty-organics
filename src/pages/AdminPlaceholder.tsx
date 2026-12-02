import { Link } from "react-router-dom";
import { ArrowLeft, Database, ShieldCheck } from "lucide-react";
import { COLLECTIONS, firebaseConfig } from "../lib/firebase";

export function AdminPlaceholder() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0a0a0a] px-6 text-white">
      <div className="w-full max-w-lg border border-neutral-800 bg-neutral-950 p-8">
        <div className="flex items-center justify-between">
          <p className="font-display text-[11px] font-bold tracking-[0.26em] uppercase">
            DIRTY ORGANICS · ADMIN
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[10px] font-medium tracking-[0.14em] text-emerald-400 uppercase">
            <ShieldCheck className="h-3 w-3" />
            Firebase Linked
          </span>
        </div>

        <h1 className="font-display mt-6 text-xl font-bold tracking-[0.06em] uppercase">
          ADMIN CONSOLE READY FOR SETUP
        </h1>
        <p className="mt-3 text-xs leading-relaxed text-neutral-400">
          Connected to the shared Ink Theory Studio / Team Dashboard Firebase project.
          Collection namespaces are pre-isolated and ready for your admin workflow rules.
        </p>

        <div className="mt-6 space-y-2 border-t border-neutral-800 pt-5 text-[11px] text-neutral-400">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-neutral-500">
              <Database className="h-3.5 w-3.5" />
              Project ID
            </span>
            <span className="font-mono text-white">{firebaseConfig.projectId}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-neutral-500">Collections</span>
            <span className="font-mono text-neutral-300">
              {Object.values(COLLECTIONS).length} isolated namespaces
            </span>
          </div>
        </div>

        <Link
          to="/"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-[10px] font-semibold tracking-[0.2em] text-black uppercase transition hover:bg-neutral-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          BACK TO STOREFRONT
        </Link>
      </div>
    </div>
  );
}
